import "server-only";
import { add, chunks, fetchJson, fetchText, log, rpc, sha1, zero, type Counts, type Importer } from "../core";

/**
 * Design assets: Iconify icon sets (metadata for every set, full SVG bodies for the most used open sets),
 * Fontsource fonts and the meodai/color-names list. Each set, font and color keeps its own license.
 */

// Fully imported icon sets: popular, permissively licensed (checked on each run from the set's own metadata).
export const FULL_ICON_SETS = ["lucide", "tabler", "ph", "mdi", "heroicons", "ri", "bi", "simple-icons"];
const OPEN_LICENSES = new Set(["MIT", "ISC", "Apache-2.0", "CC0-1.0", "CC-BY-4.0", "OFL-1.1"]);

type Collection = {
  name: string; total?: number; author?: { name?: string; url?: string }; license?: { title?: string; spdx?: string; url?: string };
  samples?: string[]; height?: number | number[]; category?: string; tags?: string[]; palette?: boolean; hidden?: boolean;
};
type IconSetJson = { prefix: string; lastModified?: number; width?: number; height?: number; icons: Record<string, { body: string; width?: number; height?: number; hidden?: boolean }> };

export const iconify: Importer = {
  source: {
    id: "iconify",
    name: "Iconify icon sets",
    kind: "github",
    url: "https://api.iconify.design/collections",
    repo: "iconify/icon-sets",
    license: "Per icon set (stored with each set)",
    attribution: "Icon data from Iconify (iconify/icon-sets). Each icon set keeps the license of its authors.",
  },
  async run({ force }) {
    const counts = zero();
    const all = await fetchJson<Record<string, Collection>>("https://api.iconify.design/collections");
    const sets = Object.entries(all).filter(([, c]) => !c.hidden).map(([prefix, c]) => {
      const row = {
        prefix, name: c.name, total: c.total ?? 0, author: c.author?.name ?? null, author_url: c.author?.url ?? null,
        license: c.license?.title ?? null, license_spdx: c.license?.spdx ?? null, license_url: c.license?.url ?? null,
        category: c.category ?? null, tags: c.tags ?? [], samples: (c.samples ?? []).slice(0, 6),
        height: typeof c.height === "number" ? c.height : Array.isArray(c.height) ? c.height[0] ?? null : null, palette: Boolean(c.palette),
      };
      return { ...row, source_hash: sha1(JSON.stringify(row)) };
    });
    add(counts, await rpc<Partial<Counts>>("library_upsert_icon_sets", { p_rows: sets }));
    log("iconify", `${sets.length} icon sets`);

    const versions = await rpc<Record<string, { version: string | null; imported: number }>>("library_icon_set_versions", {});
    const notes: string[] = [];
    let iconCount = 0;
    for (const prefix of FULL_ICON_SETS) {
      const meta = all[prefix];
      if (!meta || !OPEN_LICENSES.has(meta.license?.spdx ?? "")) { notes.push(`${prefix}: skipped (license ${meta?.license?.spdx ?? "unknown"})`); continue; }
      const json = await fetchJson<IconSetJson>(`https://raw.githubusercontent.com/iconify/icon-sets/master/json/${prefix}.json`, { timeoutMs: 90_000 });
      const version = String(json.lastModified ?? "");
      const w = json.width ?? 16;
      const h = json.height ?? 16;
      const icons = Object.entries(json.icons).filter(([, i]) => !i.hidden).map(([name, i]) => ({ name, body: i.body, width: i.width ?? w, height: i.height ?? h }));
      iconCount += icons.length;
      if (!force && versions[prefix]?.version === version && versions[prefix]?.imported === icons.length) {
        counts.unchanged += icons.length;
        continue;
      }
      for (const batch of chunks(icons, 1500)) add(counts, await rpc<Partial<Counts>>("library_upsert_icons", { p_prefix: prefix, p_rows: batch }));
      counts.removed += await rpc<number>("library_finish_icon_set", { p_prefix: prefix, p_names: icons.map((i) => i.name), p_version: version });
      log("iconify", `${prefix}: ${icons.length} icons`);
    }
    notes.push(`${iconCount} icons in ${FULL_ICON_SETS.length} full sets`);
    return { version: sha1(JSON.stringify(sets.map((s) => s.source_hash))).slice(0, 12), counts, notes };
  },
};

type Font = { id: string; family: string; subsets?: string[]; weights?: number[]; styles?: string[]; defSubset?: string; variable?: boolean; lastModified?: string; category?: string; license?: string; type?: string };

export const fontsource: Importer = {
  source: {
    id: "fontsource",
    name: "Fontsource",
    kind: "api",
    url: "https://api.fontsource.org/v1/fonts",
    repo: "fontsource/fontsource",
    license: "Per font (mostly OFL-1.1, stored with each font)",
    attribution: "Font metadata from Fontsource. Each font keeps the license of its designers.",
  },
  async run() {
    const list = await fetchJson<Font[]>("https://api.fontsource.org/v1/fonts", { timeoutMs: 60_000 });
    const rows = list.filter((f) => f.id && f.family).map((f) => {
      const row = {
        id: f.id, family: f.family, category: f.category ?? null, subsets: f.subsets ?? [], weights: f.weights ?? [], styles: f.styles ?? [],
        def_subset: f.defSubset ?? null, variable: Boolean(f.variable), license: f.license ?? null, type: f.type ?? null,
        last_modified: /^\d{4}-\d{2}-\d{2}$/.test(f.lastModified ?? "") ? f.lastModified : null,
      };
      return { ...row, source_hash: sha1(JSON.stringify(row)) };
    });
    const counts = zero();
    for (const batch of chunks(rows, 500)) add(counts, await rpc<Partial<Counts>>("library_upsert_fonts", { p_rows: batch }));
    return { version: sha1(JSON.stringify(rows.map((r) => r.source_hash))).slice(0, 12), counts };
  },
};

export const colorNames: Importer = {
  source: {
    id: "color-names",
    name: "Color names (meodai)",
    kind: "github",
    url: "https://github.com/meodai/color-names",
    repo: "meodai/color-names",
    license: "MIT",
    license_url: "https://github.com/meodai/color-names/blob/main/LICENSE",
    attribution: "Color names by David Aerne (meodai) and contributors. MIT License.",
  },
  async run({ force, lastVersion }) {
    const pkg = JSON.parse(await fetchText("https://unpkg.com/color-name-list/package.json")) as { version: string };
    const counts = zero();
    if (!force && pkg.version === lastVersion) return { version: pkg.version, counts, notes: ["Unchanged since last sync."] };
    const list = await fetchJson<{ name: string; hex: string }[]>(`https://unpkg.com/color-name-list@${pkg.version}/dist/colornames.json`, { timeoutMs: 60_000 });
    const rows = list.filter((c) => c.name && /^#[0-9a-f]{6}$/i.test(c.hex)).map((c) => ({ name: c.name.trim().slice(0, 120), hex: c.hex.toLowerCase() }));
    const unique = [...new Map(rows.map((r) => [r.name, r])).values()];
    for (const batch of chunks(unique, 2500)) add(counts, await rpc<Partial<Counts>>("library_upsert_colors", { p_rows: batch }));
    return { version: pkg.version, counts };
  },
};
