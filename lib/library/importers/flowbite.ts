import "server-only";
import { add, fetchJson, fetchText, log, pool, rpc, sha1, slugify, titleCase, upsertResources, zero, type Importer, type ResourceRow } from "../core";
import { place } from "./place";

/**
 * Flowbite (MIT): Tailwind CSS components documented with live examples. Every example block in the docs becomes
 * one resource with its HTML. Flowbite examples use Flowbite's own theme tokens, so they are not rendered here;
 * each links to its live example on flowbite.com.
 */
const REPO = "themesberg/flowbite";
const BRANCH = "main";
const ATTRIBUTION = "Flowbite by Themesberg (Bergside Inc.). MIT License. https://flowbite.com";

type Tree = { sha: string; tree: { path: string; type: string; sha: string }[] };

export function parseDoc(md: string) {
  const out: { title: string; anchor: string; html: string }[] = [];
  let heading = "";
  const re = /^##+\s+(.+)$|\{\{<\s*example\b([^>]*)>\}\}([\s\S]*?)\{\{<\s*\/example\s*>\}\}/gm;
  for (let m; (m = re.exec(md)); ) {
    if (m[1]) { heading = m[1].trim(); continue; }
    const attrs = m[2] ?? "";
    const html = (m[3] ?? "").trim();
    if (!html || html.length > 60_000) continue;
    const label = attrs.match(/agentic_label="([^"]+)"/)?.[1];
    out.push({ title: label ?? heading ?? "Example", anchor: slugify(heading || label || "example"), html });
  }
  return out;
}

export const flowbite: Importer = {
  source: {
    id: "flowbite", name: "Flowbite", kind: "github", url: "https://flowbite.com", repo: REPO, license: "MIT",
    license_url: `https://github.com/${REPO}/blob/main/LICENSE.md`, attribution: ATTRIBUTION,
  },
  async run({ force, lastVersion }) {
    const tree = await fetchJson<Tree>(`https://api.github.com/repos/${REPO}/git/trees/${BRANCH}?recursive=1`);
    const counts = zero();
    if (!force && lastVersion === tree.sha) return { version: tree.sha, counts, notes: ["Repository unchanged"] };
    const docs = tree.tree.filter((t) => t.type === "blob" && /^content\/(components|forms|typography|plugins)\/[^/]+\.md$/.test(t.path));
    const known = await rpc<Record<string, string>>("library_source_hashes", { p_source: "flowbite" });
    const rows: ResourceRow[] = [];
    const seen: string[] = [];
    const { errors } = await pool(docs, 8, async (f) => {
      const [, group, file] = f.path.split("/") as [string, string, string];
      const name = file.replace(/\.md$/, "");
      const md = await fetchText(`https://raw.githubusercontent.com/${REPO}/${BRANCH}/${f.path}`);
      const examples = parseDoc(md);
      const used = new Map<string, number>();
      for (const ex of examples) {
        const n = (used.get(ex.anchor) ?? 0) + 1;
        used.set(ex.anchor, n);
        const id = `${group}/${name}/${ex.anchor}${n > 1 ? `-${n}` : ""}`;
        seen.push(id);
        const hash = sha1(ex.title + ex.html);
        if (!force && known[id] === hash) { counts.unchanged++; continue; }
        const where = place(name, group === "forms" ? "form" : "");
        const docsUrl = `https://flowbite.com/docs/${group}/${name}/#${ex.anchor}`;
        rows.push({
          external_id: id,
          slug: `flowbite-${slugify(id)}`.slice(0, 120),
          title: `${ex.title} · ${titleCase(name)}`,
          description: `${titleCase(name)} example from Flowbite, built with Tailwind CSS. Needs the Flowbite plugin and theme.`,
          category: where.category,
          subcategory: where.sub,
          tags: [name.replace(/-/g, " "), "flowbite", "tailwind", "html"],
          framework: "tailwind",
          language: "html",
          resource_type: "component",
          website_url: docsUrl,
          preview_url: docsUrl,
          documentation_url: `https://flowbite.com/docs/${group}/${name}/`,
          github_url: `https://github.com/${REPO}/blob/main/${f.path}`,
          install_command: "npm install flowbite",
          author: "Themesberg",
          author_url: "https://github.com/themesberg",
          license: "MIT",
          attribution: ATTRIBUTION,
          renderable: false,
          meta: { needs: "flowbite" },
          source_hash: hash,
          files: [{ path: "index.html", kind: "html", content: ex.html }],
        });
      }
    });
    counts.failed += errors.length;
    add(counts, await upsertResources("flowbite", rows));
    if (!errors.length) add(counts, { removed: await rpc<number>("library_mark_removed", { p_source: "flowbite", p_seen: seen }) });
    log("flowbite", `${docs.length} docs, ${seen.length} examples, ${errors.length} failed`);
    return { version: tree.sha, counts, notes: errors.slice(0, 3).map((e) => `${e.item.path}: ${e.error}`) };
  },
};
