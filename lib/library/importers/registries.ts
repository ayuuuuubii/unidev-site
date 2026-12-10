import "server-only";
import { add, fetchJson, log, pool, rpc, sha1, titleCase, upsertResources, zero, type Importer, type ResourceRow } from "../core";
import { place } from "./place";
import { safeGetJson } from "../safe-fetch";

/**
 * Open-source component libraries published as shadcn-compatible registries (registry.json + one JSON per item
 * with its full source). Only libraries whose repository is MIT licensed are imported in full; each keeps its
 * own credit. Adding a library is one entry below.
 */
type Lib = {
  id: string; name: string; index: string; item: (name: string) => string; site: string; repo: string; author: string;
  framework: "react" | "vue" | "react-native"; install: (name: string) => string; docs?: (name: string) => string; preview?: (name: string) => string;
  types?: string[];
  /** For registries without a public index: lists item names (one GitHub tree request). */
  names?: () => Promise<string[]>;
  /** Forces every item into one place (e.g. React Native components go under mobile design). */
  fixed?: { category: string; sub: string };
  /** License of the library (defaults to MIT) and how its JSON is fetched (admin-added registries use the SSRF guard). */
  license?: string;
  get?: <T>(url: string) => Promise<T>;
  custom?: boolean;
};

const LIBS: Lib[] = [
  {
    id: "magicui", name: "Magic UI", index: "https://magicui.design/r/registry.json", item: (n) => `https://magicui.design/r/${n}.json`,
    site: "https://magicui.design", repo: "magicuidesign/magicui", author: "Magic UI", framework: "react",
    install: (n) => `npx shadcn@latest add "https://magicui.design/r/${n}.json"`, docs: (n) => `https://magicui.design/docs/components/${n}`,
  },
  {
    id: "coss-ui", name: "coss.com UI (Origin UI)", index: "https://coss.com/ui/r/registry.json", item: (n) => `https://coss.com/ui/r/${n}.json`,
    site: "https://coss.com/ui", repo: "origin-space/originui", author: "Cal.com / Origin UI", framework: "react",
    install: (n) => `npx shadcn@latest add @coss/${n}`, docs: (n) => `https://coss.com/ui/docs/components/${n}`,
  },
  {
    id: "cult-ui", name: "Cult UI", index: "https://cult-ui.com/r/registry.json", item: (n) => `https://cult-ui.com/r/${n}.json`,
    site: "https://www.cult-ui.com", repo: "nolly-studio/cult-ui", author: "Nolly Studio", framework: "react",
    install: (n) => `npx shadcn@latest add "https://cult-ui.com/r/${n}.json"`, docs: (n) => `https://www.cult-ui.com/docs/components/${n}`,
    types: ["registry:ui"],
  },
  {
    id: "eldoraui", name: "Eldora UI", index: "https://eldoraui.site/r/registry.json", item: (n) => `https://eldoraui.site/r/${n}.json`,
    site: "https://www.eldoraui.site", repo: "karthikmudunuri/eldoraui", author: "Karthik Mudunuri", framework: "react",
    install: (n) => `npx shadcn@latest add "https://eldoraui.site/r/${n}.json"`, docs: (n) => `https://www.eldoraui.site/docs/components/${n}`,
  },
  {
    id: "kibo-ui", name: "Kibo UI", index: "https://www.kibo-ui.com/r/registry.json", item: (n) => `https://www.kibo-ui.com/r/${n}.json`,
    site: "https://www.kibo-ui.com", repo: "haydenbleasel/kibo", author: "Hayden Bleasel", framework: "react",
    install: (n) => `npx shadcn@latest add "https://www.kibo-ui.com/r/${n}.json"`, docs: (n) => `https://www.kibo-ui.com/components/${n}`,
  },
  {
    id: "launch-ui", name: "Launch UI", index: "https://www.launchuicomponents.com/r/registry.json", item: (n) => `https://www.launchuicomponents.com/r/${n}.json`,
    site: "https://www.launchuicomponents.com", repo: "launch-ui/launch-ui", author: "Launch UI", framework: "react",
    install: (n) => `npx shadcn@latest add "https://www.launchuicomponents.com/r/${n}.json"`,
  },
  {
    id: "motion-primitives", name: "Motion Primitives", index: "https://motion-primitives.com/c/registry.json", item: (n) => `https://motion-primitives.com/c/${n}.json`,
    site: "https://motion-primitives.com", repo: "ibelick/motion-primitives", author: "Julien Thibeaut (ibelick)", framework: "react",
    install: (n) => `npx shadcn@latest add "https://motion-primitives.com/c/${n}.json"`, docs: (n) => `https://motion-primitives.com/docs/${n}`,
  },
  {
    id: "shadcn-vue", name: "shadcn-vue", index: "https://www.shadcn-vue.com/r/styles/new-york-v4/registry.json", item: (n) => `https://www.shadcn-vue.com/r/styles/new-york-v4/${n}.json`,
    site: "https://www.shadcn-vue.com", repo: "unovue/shadcn-vue", author: "unovue", framework: "vue",
    install: (n) => `npx shadcn-vue@latest add ${n}`, docs: (n) => `https://www.shadcn-vue.com/docs/components/${n}`,
  },
  {
    id: "react-native-reusables", name: "React Native Reusables", index: "", item: (n) => `https://reactnativereusables.com/r/nativewind/${n}.json`,
    site: "https://reactnativereusables.com", repo: "founded-labs/react-native-reusables", author: "Zach Nugent (Founded Labs)", framework: "react-native",
    install: (n) => `npx @react-native-reusables/cli@latest add ${n}`, docs: (n) => `https://reactnativereusables.com/docs/components/${n}`,
    fixed: { category: "mobile-design", sub: "mobile-components" },
    names: async () => {
      const t = await fetchJson<{ tree: { path: string; type: string }[] }>("https://api.github.com/repos/founded-labs/react-native-reusables/git/trees/main?recursive=1");
      return t.tree.filter((f) => f.type === "blob" && /^apps\/docs\/public\/r\/nativewind\/[^/]+\.json$/.test(f.path)).map((f) => f.path.split("/").pop()!.replace(/\.json$/, "")).filter((n) => n !== "registry");
    },
  },
];

type RegItem = { name: string; type: string; title?: string; description?: string; categories?: string[]; dependencies?: string[]; registryDependencies?: string[] };
type FullItem = RegItem & { files?: { path: string; content?: string; type?: string; target?: string }[] };

const KIND: Record<string, string> = { tsx: "tsx", ts: "ts", jsx: "jsx", js: "js", vue: "vue", css: "css", json: "json" };

function importerFor(lib: Lib): Importer {
  const types = lib.types ?? ["registry:ui", "registry:block", "registry:component"];
  const license = lib.license ?? "MIT";
  const attribution = `${lib.name} by ${lib.author}. ${license} License. ${lib.site}`;
  const get = lib.get ?? fetchJson;
  return {
    source: {
      id: lib.id, name: lib.name, kind: "registry", url: lib.site, repo: lib.repo, license,
      license_url: lib.repo ? `https://github.com/${lib.repo}/blob/main/LICENSE` : undefined, attribution,
      config: lib.custom ? { custom: true, index: lib.index, framework: lib.framework, author: lib.author } : undefined,
    },
    async run({ force }) {
      const index: { items: RegItem[] } = lib.names ? { items: (await lib.names()).map((name) => ({ name, type: "registry:ui" })) } : await get<{ items: RegItem[] }>(lib.index);
      const items = index.items.filter((i) => types.includes(i.type));
      const counts = zero();
      const known = await rpc<Record<string, string>>("library_source_hashes", { p_source: lib.id });
      const rows: ResourceRow[] = [];
      const { errors } = await pool(items, 6, async (it) => {
        const full = await get<FullItem>(lib.item(it.name));
        const files = (full.files ?? []).filter((f) => typeof f.content === "string" && f.content.length < 150_000).slice(0, 12);
        if (!files.length) return;
        const hash = sha1(JSON.stringify([full.title, full.description, full.dependencies, files.map((f) => [f.path, f.content])]));
        if (!force && known[it.name] === hash) { counts.unchanged++; return; }
        const block = it.type === "registry:block";
        const title = full.title && full.title !== it.name ? full.title : titleCase(it.name);
        if (lib.names && !types.includes(full.type)) return;
        const where = lib.fixed ?? place(it.name, title, block ? (full.description ?? "") : "", (it.categories ?? []).join(" "));
        rows.push({
          external_id: it.name,
          slug: `${lib.id}-${it.name}`.toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
          title,
          description: full.description ?? it.description ?? null,
          category: where.category,
          subcategory: where.sub,
          tags: [...new Set([...(it.categories ?? []), block ? "block" : "component", lib.framework, "tailwind", ...(full.dependencies ?? []).filter((d) => /motion|framer|gsap|three|reka|radix|base-ui/.test(d)).slice(0, 3)])].slice(0, 12),
          framework: lib.framework,
          language: lib.framework === "vue" ? "vue" : "tsx",
          resource_type: block ? "block" : "component",
          website_url: lib.docs ? lib.docs(it.name) : lib.site,
          documentation_url: lib.docs ? lib.docs(it.name) : null,
          preview_url: lib.preview ? lib.preview(it.name) : null,
          github_url: lib.repo ? `https://github.com/${lib.repo}` : null,
          install_command: lib.install(it.name),
          author: lib.author,
          license,
          attribution,
          renderable: false,
          meta: { dependencies: full.dependencies ?? [], registryDependencies: full.registryDependencies ?? [] },
          source_hash: hash,
          files: files.map((f) => {
            const ext = f.path.split(".").pop()!.toLowerCase();
            return { path: f.target || f.path, kind: KIND[ext] ?? "text", content: f.content! };
          }),
        });
      });
      counts.failed += errors.length;
      add(counts, await upsertResources(lib.id, rows));
      // Items that left the registry are marked removed, but only when every item was read.
      if (!errors.length) add(counts, { removed: await rpc<number>("library_mark_removed", { p_source: lib.id, p_seen: items.map((i) => i.name) }) });
      log(lib.id, `${items.length} items, ${errors.length} failed`);
      return { version: sha1(JSON.stringify(items.map((i) => i.name))).slice(0, 12), counts, notes: errors.slice(0, 3).map((e) => `${e.item.name}: ${e.error}`) };
    },
  };
}

export const REGISTRY_IMPORTERS: Importer[] = LIBS.map(importerFor);

/**
 * A registry an admin added from /admin/library. Its index URL was checked when it was added and every request
 * goes through the SSRF guard; items must live next to the index (same host and folder).
 */
export type CustomRegistry = { id: string; name: string; url: string; license: string | null; config: { index?: string; framework?: string; author?: string } };

export function customRegistryImporter(row: CustomRegistry): Importer | null {
  const index = row.config.index;
  if (!index || !row.license) return null;
  const base = index.replace(/registry\.json(\?.*)?$/, "");
  return importerFor({
    id: row.id, name: row.name, index, item: (n) => `${base}${encodeURIComponent(n)}.json`, site: row.url, repo: "",
    author: row.config.author || row.name, framework: row.config.framework === "vue" ? "vue" : "react",
    install: (n) => `npx shadcn@latest add "${base}${n}.json"`, license: row.license, get: safeGetJson, custom: true,
  });
}
