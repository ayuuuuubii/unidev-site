import "server-only";
import { getOverview, getResource, searchColors, searchFonts, searchIcons, searchResources, type Card } from "./data";
import { siteUrl } from "@/lib/polar";

/*
 * The design & dev library on the uniDev connector: the customer's own Claude can search real open-source components,
 * templates, icons, fonts and colors, read a component's code with its license, and reuse it in what it builds.
 * Read-only; every result carries the license and attribution to keep.
 */
type Content = { type: "text"; text: string };
type Result = { content: Content[]; isError?: boolean; structuredContent?: Record<string, unknown> };

const str = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown, def: number, max: number) => Math.max(1, Math.min(max, Number.isFinite(Number(v)) ? Number(v) : def));
const text = (t: string, structured?: Record<string, unknown>): Result => ({ content: [{ type: "text", text: t }], structuredContent: structured });
const fail = (t: string): Result => ({ content: [{ type: "text", text: t }], isError: true });
const MAX_FILE = 40_000;

const FRAMEWORKS = ["react", "vue", "tailwind", "html-css", "react-native", "svelte", "angular", "javascript", "flutter"];

export const LIBRARY_TOOLS = [
  {
    name: "search_library",
    title: "Search the design & dev library",
    description:
      "Searches the uniDev library of real open-source resources: UI components (buttons, cards, forms, loaders, navbars…), website sections (hero, pricing, footer), dashboards, landing pages and website templates, mobile UI kits and React Native components, design systems, CSS animations and JavaScript/React/Vue libraries. Returns slugs, titles, license, framework and links. Then call get_library_resource for the code.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What to find, e.g. 'glowing button', 'pricing table', 'admin dashboard'." },
        category: { type: "string", description: "Optional top category slug (call with list_categories=true to see them)." },
        subcategory: { type: "string", description: "Optional subcategory slug, e.g. buttons, website-sections, dashboards, backgrounds." },
        framework: { type: "string", enum: FRAMEWORKS, description: "Optional framework filter." },
        sort: { type: "string", enum: ["relevance", "popular", "newest"], description: "Default relevance (popular when no query)." },
        limit: { type: "number", description: "1–25, default 10." },
        list_categories: { type: "boolean", description: "When true, also returns every category and subcategory with counts." },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_library_resource",
    title: "Get a library resource with its code",
    description:
      "Returns one library resource by slug: its source files (HTML/CSS, TSX, Vue…), install command, dependencies, documentation and demo links, license and the attribution to keep when reusing it.",
    inputSchema: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "search_icons",
    title: "Search open-source icons",
    description: "Searches open-source icon sets (Lucide, Tabler, Material Symbols, Phosphor and more). Returns each icon as an SVG you can inline, with its set's license.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string" }, set: { type: "string", description: "Optional icon set prefix, e.g. lucide, tabler, mdi, ph." }, limit: { type: "number", description: "1–30, default 12." } },
      required: ["query"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "search_fonts",
    title: "Search open-source fonts",
    description: "Searches open-source fonts (Fontsource / Google Fonts and more): family, category, weights, license and the CSS @import or npm install to use it.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string" }, category: { type: "string", enum: ["sans-serif", "serif", "display", "handwriting", "monospace"] }, limit: { type: "number", description: "1–20, default 8." } },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "search_colors",
    title: "Search named colors",
    description: "Finds named colors by name or hex prefix (e.g. 'ocean', '#1e3a'). Useful to name a palette or pick close shades.",
    inputSchema: { type: "object", properties: { query: { type: "string" }, limit: { type: "number", description: "1–40, default 16." } }, required: ["query"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

const line = (c: Card) =>
  `- ${c.slug} — ${c.title}${c.framework ? ` [${c.framework}]` : ""}${c.license ? ` · ${c.license}` : ""}${c.stars ? ` · ★${c.stars}` : ""}${c.description ? `\n  ${c.description.slice(0, 160)}` : ""}`;

export async function callLibraryTool(name: string, args: Record<string, unknown>): Promise<Result> {
  switch (name) {
    case "search_library": {
      const q = str(args.query);
      const framework = str(args.framework, 20);
      const sort = str(args.sort, 12);
      const r = await searchResources({
        q: q || undefined, category: str(args.category, 60) || undefined, sub: str(args.subcategory, 60) || undefined,
        framework: FRAMEWORKS.includes(framework) ? framework : undefined,
        sort: ["popular", "newest", "relevance"].includes(sort) ? sort : q ? undefined : "popular", limit: num(args.limit, 10, 25),
      });
      let out = r.items.length
        ? `${r.total}${r.capped ? "+" : ""} results. Top ${r.items.length}:\n${r.items.map(line).join("\n")}\n\nCall get_library_resource with a slug for its code. Browse: ${siteUrl()}/library`
        : "No results. Try other words, or drop the filters.";
      if (args.list_categories === true) {
        const o = await getOverview();
        const top = o.categories.filter((c) => !c.parent);
        out += `\n\nCategories:\n${top.map((t) => `- ${t.slug} (${t.count}): ${o.categories.filter((c) => c.parent === t.slug).map((s) => `${s.slug} ${s.count}`).join(", ")}`).join("\n")}`;
      }
      return text(out, { total: r.total, items: r.items.map(({ preview: _p, ...c }) => c) });
    }
    case "get_library_resource": {
      const slug = str(args.slug, 140);
      const d = slug ? await getResource(slug) : null;
      if (!d) return fail(`No resource "${slug}". Use search_library to find slugs.`);
      const r = d.resource;
      let budget = MAX_FILE;
      const files = d.files.map((f) => {
        const body = f.content.length > budget ? `${f.content.slice(0, Math.max(0, budget))}\n/* … truncated; full file at ${siteUrl()}/library/r/${r.slug} */` : f.content;
        budget -= f.content.length;
        return `--- ${f.path} ---\n${body}`;
      });
      const deps = (r.meta?.dependencies as string[] | undefined)?.join(", ");
      const head = [
        `${r.title} (${r.slug})`,
        r.description,
        `Framework: ${r.framework ?? "—"} · Type: ${r.resource_type} · Source: ${d.source.name}`,
        `License: ${r.license ?? d.source.license ?? "see source"}. Keep this attribution: ${r.attribution ?? d.source.attribution ?? d.source.name}`,
        r.install_command && `Install: ${r.install_command}`,
        deps && `Dependencies: ${deps}`,
        r.meta?.tailwind ? `Styling: Tailwind CSS ${r.meta?.tw4 ? "v4" : "v3"} utility classes.` : null,
        r.meta?.needs === "flowbite" ? "Needs the Flowbite Tailwind plugin and theme." : null,
        r.documentation_url && `Docs: ${r.documentation_url}`,
        r.preview_url && `Live demo: ${r.preview_url}`,
        r.github_url && `Code: ${r.github_url}`,
        `Library page: ${siteUrl()}/library/r/${r.slug}`,
      ].filter(Boolean).join("\n");
      return text(files.length ? `${head}\n\n${files.join("\n\n")}` : `${head}\n\nThis entry is a link to an open-source project (no files stored); see its repository.`);
    }
    case "search_icons": {
      const q = str(args.query, 60);
      if (!q) return fail("Give a word to search for.");
      const r = await searchIcons({ q, prefix: str(args.set, 40) || undefined, limit: num(args.limit, 12, 30) });
      if (!r.items.length) return text("No icons found. Try a simpler English word (e.g. 'home', 'arrow', 'user').");
      const svg = (i: { body: string; width: number; height: number }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${i.width} ${i.height}" width="24" height="24">${i.body}</svg>`;
      return text(`${r.total} icons. Licenses: see ${siteUrl()}/library/icons (each set lists its own, e.g. Lucide ISC, Tabler MIT).\n\n${r.items.map((i) => `${i.prefix}:${i.name}\n${svg(i)}`).join("\n\n")}`);
    }
    case "search_fonts": {
      const category = str(args.category, 20);
      const r = await searchFonts({ q: str(args.query, 60) || undefined, category: category || undefined, limit: num(args.limit, 8, 20) });
      if (!r.items.length) return text("No fonts found.");
      return text(r.items.map((f) =>
        `- ${f.family} (${f.category ?? "font"}) · weights ${f.weights.join(", ")}${f.variable ? " · variable" : ""} · ${f.license ?? "OFL"}\n  npm install @fontsource${f.variable ? "-variable" : ""}/${f.id}  ·  CSS: font-family: "${f.family}", ${f.category === "serif" ? "serif" : f.category === "monospace" ? "monospace" : "sans-serif"};`).join("\n"));
    }
    case "search_colors": {
      const q = str(args.query, 40);
      if (!q) return fail("Give a name or a hex prefix.");
      const r = await searchColors({ q, limit: num(args.limit, 16, 40) });
      return text(r.items.length ? r.items.map((c) => `${c.hex}  ${c.name}`).join("\n") : "No colors found.");
    }
  }
  return fail(`Unknown tool ${name}`);
}
