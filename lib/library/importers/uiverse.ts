import "server-only";
import { fetchJson, fetchText, headCommit, log, pool, rpc, slugify, titleCase, upsertResources, zero, add, type Importer, type ResourceRow } from "../core";

/**
 * uiverse-io/galaxy (MIT): ~3,800 HTML/CSS (and Tailwind) components, one .html file each, grouped by folder.
 * Incremental: the git blob SHA of each file is its source hash, so only new or changed files are downloaded.
 */
const REPO = "uiverse-io/galaxy";
const BRANCH = "main";

const FOLDERS: Record<string, { sub: string; noun: string }> = {
  Buttons: { sub: "buttons", noun: "Button" },
  Cards: { sub: "cards", noun: "Card" },
  Checkboxes: { sub: "checkboxes", noun: "Checkbox" },
  Forms: { sub: "forms", noun: "Form" },
  Inputs: { sub: "inputs", noun: "Input" },
  Notifications: { sub: "notifications", noun: "Notification" },
  Patterns: { sub: "patterns", noun: "Pattern" },
  "Radio-buttons": { sub: "radio-buttons", noun: "Radio button" },
  "Toggle-switches": { sub: "toggle-switches", noun: "Toggle switch" },
  Tooltips: { sub: "tooltips", noun: "Tooltip" },
  loaders: { sub: "loaders", noun: "Loader" },
};

type Tree = { truncated: boolean; tree: { path: string; type: string; sha: string; size?: number }[] };

/** Splits a uiverse file into its markup and its <style> block, and reads the "From Uiverse.io by X - Tags: …" notice. */
export function parseUiverse(content: string) {
  const styles = [...content.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]!.trim());
  const html = content.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").trim();
  const notice = content.match(/From Uiverse\.io by\s+([^\s*]+)\s*(?:-\s*Tags:\s*([^*\n]*?))?\s*(?:\*\/|-->|$)/m);
  const tags = (notice?.[2] ?? "").split(",").map((t) => t.trim().toLowerCase()).filter((t) => t && t.length <= 40);
  return { html, css: styles.join("\n\n"), author: notice?.[1] ?? null, tags: [...new Set(tags)] };
}

export const uiverse: Importer = {
  source: {
    id: "uiverse",
    name: "Uiverse (galaxy)",
    kind: "github",
    url: `https://github.com/${REPO}`,
    repo: REPO,
    license: "MIT",
    license_url: `https://github.com/${REPO}/blob/${BRANCH}/LICENSE`,
    attribution: "Components from Uiverse.io by their authors. MIT License, Copyright (c) 2023 Uiverse.io.",
  },
  async run({ force, lastVersion }) {
    const version = await headCommit(REPO, BRANCH);
    const counts = zero();
    if (!force && version === lastVersion) return { version, counts, notes: ["Unchanged since last sync."] };

    const tree = await fetchJson<Tree>(`https://api.github.com/repos/${REPO}/git/trees/${version}?recursive=1`);
    if (tree.truncated) throw new Error("GitHub tree listing was truncated");
    const files = tree.tree.filter((f) => f.type === "blob" && f.path.endsWith(".html") && FOLDERS[f.path.split("/")[0]!]);
    const known = await rpc<Record<string, string>>("library_source_hashes", { p_source: "uiverse" });
    const todo = files.filter((f) => known[f.path] !== f.sha);
    counts.unchanged += files.length - todo.length;
    log("uiverse", `${files.length} components in ${version.slice(0, 7)}, ${todo.length} to fetch`);

    const rows: ResourceRow[] = [];
    const { errors } = await pool(todo, 16, async (f) => {
      const content = await fetchText(`https://raw.githubusercontent.com/${REPO}/${version}/${encodeURI(f.path)}`);
      const [folder, file] = f.path.split("/") as [string, string];
      const meta = FOLDERS[folder]!;
      const base = file.replace(/\.html$/, "");
      const handle = base.includes("_") ? base.slice(0, base.indexOf("_")) : null;
      const name = base.includes("_") ? base.slice(base.indexOf("_") + 1) : base;
      const p = parseUiverse(content);
      const author = p.author ?? handle;
      const tailwind = !p.css || p.tags.some((t) => t.includes("tailwind"));
      rows.push({
        external_id: f.path,
        slug: slugify(`uiverse-${author ?? "anon"}-${name}`),
        title: titleCase(name.replace(/-\d+$/, "")),
        description: `${meta.noun} by ${author ?? "a Uiverse author"}, made with ${tailwind ? "HTML and Tailwind CSS" : "HTML and CSS"}.${p.tags.length ? ` Tags: ${p.tags.join(", ")}.` : ""}`,
        category: "ui-components",
        subcategory: meta.sub,
        tags: p.tags,
        framework: tailwind ? "tailwind" : "html-css",
        language: "html",
        resource_type: "component",
        github_url: `https://github.com/${REPO}/blob/${BRANCH}/${f.path}`,
        author,
        license: "MIT",
        attribution: `From Uiverse.io by ${author ?? "unknown"}. MIT License, Copyright (c) 2023 Uiverse.io.`,
        renderable: true,
        meta: { tailwind, folder, size: f.size ?? null },
        source_hash: f.sha,
        files: [
          { path: "index.html", kind: "html", content: p.html },
          ...(p.css ? [{ path: "style.css", kind: "css", content: p.css }] : []),
        ],
      });
    });
    counts.failed += errors.length;
    if (errors.length) log("uiverse", `${errors.length} failed, first: ${errors[0]!.error}`);
    add(counts, await upsertResources("uiverse", rows));
    counts.removed += errors.length ? 0 : await rpc<number>("library_mark_removed", { p_source: "uiverse", p_seen: files.map((f) => f.path) });
    return { version, counts };
  },
};
