import "server-only";
import { add, fetchJson, fetchText, log, pool, rpc, sha1, titleCase, upsertResources, zero, type Importer, type ResourceRow } from "../core";
import { place } from "./place";

/**
 * HyperUI (MIT): free Tailwind CSS v4 components, marketing sections and application UI. Each example is a full
 * HTML file (light, and usually a -dark twin). One tree request per sync; files come from raw.githubusercontent.
 */
const REPO = "markmead/hyperui";
const BRANCH = "main";
const ATTRIBUTION = "HyperUI by Mark Mead. MIT License. https://hyperui.dev";
const SMALL = /(button|badge|toggle|checkbox|radio|input|select|loader|avatar|breadcrumb|divider|tooltip|dropdown|progress|skip|pagination|kbd|steps)/;

type Tree = { sha: string; tree: { path: string; type: string; sha: string }[] };

/** Body content (with the body's own classes kept on a wrapper) and the example's title. */
export function parseExample(doc: string) {
  const title = doc.match(/<title>([^<]*)<\/title>/i)?.[1]?.split(" - ")[0]?.trim() || null;
  const body = doc.match(/<body([^>]*)>([\s\S]*?)<\/body>/i);
  const cls = body?.[1]?.match(/class="([^"]*)"/)?.[1] ?? "";
  const inner = (body?.[2] ?? doc).trim();
  return { title, html: cls ? `<div class="${cls}">\n${inner}\n</div>` : inner };
}

export const hyperui: Importer = {
  source: {
    id: "hyperui", name: "HyperUI", kind: "github", url: "https://hyperui.dev", repo: REPO, license: "MIT",
    license_url: `https://github.com/${REPO}/blob/main/LICENSE`, attribution: ATTRIBUTION,
  },
  async run({ force, lastVersion }) {
    const tree = await fetchJson<Tree>(`https://api.github.com/repos/${REPO}/git/trees/${BRANCH}?recursive=1`);
    const counts = zero();
    if (!force && lastVersion === tree.sha) return { version: tree.sha, counts, notes: ["Repository unchanged"] };
    const all = tree.tree.filter((t) => t.type === "blob" && /^public\/examples\/[^/]+\/[^/]+\/\d+(-dark)?\.html$/.test(t.path));
    const light = all.filter((t) => !t.path.endsWith("-dark.html"));
    const blobs = new Map(all.map((t) => [t.path, t.sha]));
    const known = await rpc<Record<string, string>>("library_source_hashes", { p_source: "hyperui" });
    const rows: ResourceRow[] = [];
    const { errors } = await pool(light, 10, async (f) => {
      const [, , group, collection, file] = f.path.split("/") as [string, string, string, string, string];
      const n = file.replace(".html", "");
      const darkPath = f.path.replace(".html", "-dark.html");
      const hash = sha1(`${f.sha}:${blobs.get(darkPath) ?? ""}`);
      const id = `${group}/${collection}/${n}`;
      if (!force && known[id] === hash) { counts.unchanged++; return; }
      const raw = (p: string) => fetchText(`https://raw.githubusercontent.com/${REPO}/${BRANCH}/${p}`);
      const main = parseExample(await raw(f.path));
      const dark = blobs.has(darkPath) ? parseExample(await raw(darkPath)) : null;
      const coll = titleCase(collection);
      const where = place(group === "marketing" && collection === "headers" ? "navbar" : collection.replace(/s$/, ""));
      const title = main.title ? `${main.title} · ${coll}` : `${coll} ${n}`;
      rows.push({
        external_id: id,
        slug: `hyperui-${group}-${collection}-${n}`,
        title,
        description: `${coll} example from HyperUI (${group === "application" ? "application UI" : group}), built with Tailwind CSS v4.`,
        category: where.category,
        subcategory: where.sub,
        tags: [collection.replace(/-/g, " "), group, "tailwind", "html", ...(dark ? ["dark mode"] : [])],
        framework: "tailwind",
        language: "html",
        resource_type: "component",
        website_url: `https://hyperui.dev/components/${group}/${collection}`,
        preview_url: `https://hyperui.dev/components/${group}/${collection}`,
        github_url: `https://github.com/${REPO}/blob/main/${f.path}`,
        author: "Mark Mead",
        author_url: "https://github.com/markmead",
        license: "MIT",
        attribution: ATTRIBUTION,
        renderable: true,
        meta: { tailwind: true, tw4: true, full: !SMALL.test(collection), group, collection },
        source_hash: hash,
        files: [
          { path: "index.html", kind: "html", content: main.html },
          ...(dark ? [{ path: "index-dark.html", kind: "html", content: dark.html }] : []),
        ],
      });
    });
    counts.failed += errors.length;
    add(counts, await upsertResources("hyperui", rows));
    if (!errors.length) add(counts, { removed: await rpc<number>("library_mark_removed", { p_source: "hyperui", p_seen: light.map((f) => f.path.replace(/^public\/examples\//, "").replace(/\.html$/, "")) }) });
    log("hyperui", `${light.length} examples, ${errors.length} failed`);
    return { version: tree.sha, counts, notes: errors.slice(0, 3).map((e) => `${e.item.path}: ${e.error}`) };
  },
};
