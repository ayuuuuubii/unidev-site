import "server-only";
import { log, rpc } from "../core";
import { assess, BLOCKING, type Kind } from "./quality";
import { cssProblems, sanitizeHtml } from "./sanitize";
import { tailwindToScoped } from "./tailwind";

/*
 * Prepares library resources for the AI assistant: scores every component and stores the screen-ready code.
 * - "code": native HTML/CSS (uiverse) or Tailwind converted to scoped CSS (HyperUI, Flowbite, Tailwind uiverse);
 * - "reference": React, Vue and React Native sources (shadcn, shadcn-vue, Magic UI, ...) and Tailwind sections too
 *   big for a phone screen: the assistant reads their structure and rebuilds it in HTML/CSS; their code never runs;
 * - "none": no code stored, or a licence that is not permissive.
 * Runs after each component sync and on demand (`npm run import:ai`); only new or changed resources are redone.
 */

export const AI_SOURCES = ["uiverse", "hyperui", "flowbite", "shadcn", "shadcn-vue", "magicui", "cult-ui", "coss-ui", "eldoraui", "kibo-ui", "launch-ui", "motion-primitives", "react-native-reusables", "github-topics", "shadcn-registries"];
const PERMISSIVE = new Set(["MIT", "ISC", "Apache-2.0", "BSD-3-Clause", "BSD-2-Clause", "CC0-1.0", "Unlicense", "0BSD"]);

type Todo = {
  id: number; slug: string; source_id: string; framework: string | null; category: string | null; subcategory: string | null; tags: string[] | null;
  title: string; license: string | null; source_hash: string | null; files: { path: string; kind: string; content: string }[];
};
type Prep = { id: number; source_hash: string | null; usable: "code" | "reference" | "none"; quality: number; dims: object; flags: string[]; style: object; html: string | null; css: string | null; code: string | null };

const none = (t: Todo, flags: string[]): Prep => ({ id: t.id, source_hash: t.source_hash, usable: "none", quality: 0, dims: {}, flags, style: {}, html: null, css: null, code: null });

function mainSource(t: Todo) {
  const src = t.files.filter((f) => ["tsx", "jsx", "vue", "ts"].includes(f.kind) && !/\.(test|stories|d)\./.test(f.path));
  if (!src.length) return null;
  const name = t.slug.split("-").slice(-2).join("-");
  return (src.find((f) => f.path.toLowerCase().includes(name)) ?? src.filter((f) => f.kind !== "ts").sort((a, b) => b.content.length - a.content.length)[0] ?? src[0])!;
}

/** Trims a source file for the prompt: drops license banners and blank runs, keeps imports (they show dependencies). */
function excerpt(code: string, max = 4000) {
  const c = code.replace(/^\/\*[\s\S]*?\*\/\s*/, "").replace(/\n{3,}/g, "\n\n").trim();
  return c.length > max ? `${c.slice(0, max)}\n/* ... trimmed ... */` : c;
}

export async function prepareOne(t: Todo): Promise<Prep> {
  if (!PERMISSIVE.has(t.license ?? "")) return none(t, ["license-not-permissive"]);
  const htmlFile = t.files.find((f) => f.kind === "html" && !/dark/i.test(f.path)) ?? t.files.find((f) => f.kind === "html");
  const cssFile = t.files.find((f) => f.kind === "css");
  const tailwind = t.framework === "tailwind" || ["hyperui", "flowbite"].includes(t.source_id);

  if (htmlFile && !tailwind && cssFile) {
    const { html, flags: sf } = sanitizeHtml(htmlFile.content);
    const css = cssFile.content.trim();
    const a = assess({ kind: "css", html, css, title: t.title });
    const flags = [...new Set([...a.flags, ...sf, ...cssProblems(css)])];
    const blocked = flags.some((f) => BLOCKING.has(f)) || html.length + css.length > 9000;
    return { id: t.id, source_hash: t.source_hash, usable: blocked ? "none" : "code", quality: a.score, dims: a.dims, flags, style: a.style, html: blocked ? null : html, css: blocked ? null : css, code: null };
  }

  if (htmlFile && tailwind) {
    const { html, flags: sf } = sanitizeHtml(htmlFile.content);
    const a = assess({ kind: "tailwind", html, title: t.title });
    let conv;
    try {
      conv = await tailwindToScoped(html, { flowbite: t.source_id === "flowbite" });
    } catch {
      return { ...none(t, ["conversion-failed"]), quality: a.score, dims: a.dims, style: a.style, code: excerpt(html), usable: "reference" };
    }
    const flags = new Set([...a.flags, ...sf]);
    const ratio = conv.total ? conv.unknown.length / conv.total : 0;
    let score = a.score;
    if (ratio > 0.12) { flags.add("some-classes-unsupported"); score -= 10; }
    // Menus, modals and tabs that open with the library's JavaScript stay closed in a screen without scripts.
    if (/\sdata-(dropdown|modal|collapse|drawer|dismiss|tabs|accordion|tooltip|popover|carousel|dial|copy)[a-z-]*=/i.test(html)) { flags.add("needs-script"); score -= 8; }
    const tooBig = conv.html.length > 12000 || conv.css.length > 16000;
    if (tooBig) flags.add("too-large-for-screen");
    if (ratio > 0.35) flags.add("unsupported-classes");
    const blocked = ratio > 0.35 || tooBig || ["fixed-size", "trivial"].some((f) => flags.has(f));
    if (blocked) {
      // Still worth reading for its structure (sections, dashboards): a reference, not code to paste.
      return { id: t.id, source_hash: t.source_hash, usable: html.length > 200 ? "reference" : "none", quality: Math.max(0, score), dims: a.dims, flags: [...flags], style: a.style, html: null, css: null, code: excerpt(html, 5000) };
    }
    return { id: t.id, source_hash: t.source_hash, usable: "code", quality: Math.max(0, score), dims: a.dims, flags: [...flags], style: { ...a.style, accent: conv.accent }, html: conv.html, css: conv.css, code: null };
  }

  const src = mainSource(t);
  if (src && src.content.length >= 150) {
    const kind: Kind = src.kind === "vue" ? "vue" : "react";
    const a = assess({ kind, code: src.content, title: t.title });
    return { id: t.id, source_hash: t.source_hash, usable: "reference", quality: a.score, dims: a.dims, flags: a.flags, style: a.style, html: null, css: null, code: excerpt(src.content) };
  }
  return none(t, ["no-code"]);
}

/** Prepares stale resources of the given sources until done or out of time. */
export async function prepareAi(sources = AI_SOURCES, budgetMs = 240_000) {
  const t0 = Date.now();
  const totals = { prepared: 0, code: 0, reference: 0, none: 0 };
  while (Date.now() - t0 < budgetMs) {
    const todo = await rpc<Todo[]>("library_ai_todo", { p_sources: sources, p_limit: 120 });
    if (!todo.length) break;
    const out: Prep[] = [];
    for (let i = 0; i < todo.length; i += 8) {
      out.push(...(await Promise.all(todo.slice(i, i + 8).map((t) => prepareOne(t).catch(() => none(t, ["prepare-failed"]))))));
    }
    await rpc("library_ai_save", { p: out });
    for (const p of out) totals[p.usable]++;
    totals.prepared += out.length;
    log("ai", `prepared ${totals.prepared} (${totals.code} code, ${totals.reference} reference, ${totals.none} none)`);
  }
  return { ...totals, done: Date.now() - t0 < budgetMs, ms: Date.now() - t0 };
}
