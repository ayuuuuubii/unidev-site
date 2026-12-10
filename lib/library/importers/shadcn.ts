import "server-only";
import { fetchJson, fileKind, log, pool, rpc, sha1, upsertResources, zero, add, titleCase, type Importer, type ResourceRow } from "../core";

/**
 * shadcn/ui (MIT): the official registry (new-york-v4 style) — UI components and blocks with their full source,
 * plus the public directory of third-party shadcn registries (metadata and links only).
 */
const BASE = "https://ui.shadcn.com/r/styles/new-york-v4";

type RegItem = { name: string; type: string; title?: string; description?: string; categories?: string[]; dependencies?: string[]; registryDependencies?: string[] };
type FullItem = RegItem & { files?: { path: string; content?: string; type?: string; target?: string }[] };

/** Where a shadcn component or block belongs in the library. */
function place(name: string, type: string, categories: string[] = []): { category: string; sub: string } {
  const ui = (sub: string) => ({ category: "ui-components", sub });
  if (type === "registry:block") {
    if (name.startsWith("dashboard")) return { category: "website-design", sub: "dashboards" };
    if (name.startsWith("sidebar")) return ui("sidebars");
    if (name.startsWith("login") || name.startsWith("signup") || categories.includes("authentication")) return ui("authentication-forms");
    if (name.startsWith("chart")) return ui("charts");
    if (name.startsWith("calendar")) return ui("calendars");
    return ui("other-components");
  }
  const map: [RegExp, string][] = [
    [/^button(-group)?$/, "buttons"], [/^card$/, "cards"], [/^(input|input-group|input-otp|textarea|native-select|select|slider|label)$/, "inputs"],
    [/^(form|field)$/, "forms"], [/^checkbox$/, "checkboxes"], [/^radio-group$/, "radio-buttons"], [/^(switch|toggle|toggle-group)$/, "toggle-switches"],
    [/^(spinner|skeleton|progress)$/, "loaders"], [/^(navigation-menu|menubar|breadcrumb|pagination)$/, "navigation-bars"], [/^sidebar$/, "sidebars"],
    [/^(dialog|alert-dialog|sheet|drawer)$/, "modals"], [/^table$/, "tables"], [/^(dropdown-menu|context-menu|combobox|command)$/, "dropdowns"],
    [/^(tooltip|hover-card|popover)$/, "tooltips"], [/^(accordion|collapsible)$/, "accordion"], [/^tabs$/, "tabs"],
    [/^(sonner|alert|toast)$/, "notifications"], [/^chart$/, "charts"], [/^calendar$/, "calendars"],
  ];
  return ui(map.find(([re]) => re.test(name))?.[1] ?? "other-components");
}

export const shadcn: Importer = {
  source: {
    id: "shadcn",
    name: "shadcn/ui",
    kind: "registry",
    url: "https://ui.shadcn.com",
    repo: "shadcn-ui/ui",
    license: "MIT",
    license_url: "https://github.com/shadcn-ui/ui/blob/main/LICENSE.md",
    attribution: "shadcn/ui by shadcn. MIT License.",
  },
  async run({ force, lastVersion }) {
    const index = await fetchJson<{ items: RegItem[] }>(`${BASE}/registry.json`);
    const items = index.items.filter((i) => i.type === "registry:ui" || i.type === "registry:block");
    const counts = zero();
    const known = await rpc<Record<string, string>>("library_source_hashes", { p_source: "shadcn" });
    const rows: ResourceRow[] = [];
    // Each item file holds the real source; its hash decides whether the row changes.
    const { errors } = await pool(items, 8, async (it) => {
      const full = await fetchJson<FullItem>(`${BASE}/${it.name}.json`);
      const files = (full.files ?? []).filter((f) => typeof f.content === "string" && f.content.length < 200_000);
      const hash = sha1(JSON.stringify([full.description, full.dependencies, full.registryDependencies, files.map((f) => [f.path, f.content])]));
      if (!force && known[it.name] === hash) { counts.unchanged++; return; }
      const block = it.type === "registry:block";
      const { category, sub } = place(it.name, it.type, it.categories);
      const firstPath = files[0]?.path;
      rows.push({
        external_id: it.name,
        slug: `shadcn-${it.name}`,
        title: it.title ?? titleCase(it.name),
        description: full.description ?? it.description ?? null,
        category,
        subcategory: sub,
        tags: [...new Set([...(it.categories ?? []), block ? "block" : "component", "shadcn", "radix", "tailwind"])],
        framework: "react",
        language: "tsx",
        resource_type: block ? "block" : "component",
        preview_url: block ? `https://ui.shadcn.com/view/new-york-v4/${it.name}` : null,
        website_url: block ? "https://ui.shadcn.com/blocks" : `https://ui.shadcn.com/docs/components/${it.name}`,
        documentation_url: block ? null : `https://ui.shadcn.com/docs/components/${it.name}`,
        github_url: firstPath ? `https://github.com/shadcn-ui/ui/blob/main/apps/v4/${firstPath}` : "https://github.com/shadcn-ui/ui",
        install_command: `npx shadcn@latest add ${it.name}`,
        author: "shadcn",
        license: "MIT",
        attribution: "shadcn/ui by shadcn. MIT License.",
        renderable: false,
        meta: { dependencies: full.dependencies ?? [], registryDependencies: full.registryDependencies ?? [], style: "new-york-v4" },
        source_hash: hash,
        files: files.map((f) => ({ path: f.target || f.path.split("/").slice(-2).join("/"), kind: fileKind(f.path), content: f.content! })),
      });
    });
    counts.failed += errors.length;
    if (errors.length) log("shadcn", `${errors.length} failed, first: ${errors[0]!.error}`);
    add(counts, await upsertResources("shadcn", rows));
    if (!errors.length) counts.removed += await rpc<number>("library_mark_removed", { p_source: "shadcn", p_seen: items.map((i) => i.name) });
    void lastVersion;
    return { version: sha1(JSON.stringify(items.map((i) => i.name))).slice(0, 12), counts };
  },
};

type Registry = { name: string; homepage?: string; url?: string; description?: string; health?: { status?: string; score?: number } };

export const shadcnRegistries: Importer = {
  source: {
    id: "shadcn-registries",
    name: "shadcn registry directory",
    kind: "api",
    url: "https://ui.shadcn.com/r/registries.json",
    repo: "shadcn-ui/ui",
    license: "Directory metadata; each registry has its own license",
    attribution: "Registry directory published by shadcn/ui. Links only; code stays with each registry.",
  },
  async run() {
    const list = await fetchJson<Registry[]>("https://ui.shadcn.com/r/registries.json");
    const valid = list.filter((r) => r.name && r.homepage && /^https:\/\//.test(r.homepage));
    const rows: ResourceRow[] = valid.map((r) => {
      const label = r.name.replace(/^@/, "");
      return {
        external_id: r.name,
        slug: `registry-${label.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`,
        title: titleCase(label),
        description: r.description ?? null,
        category: "ui-components",
        subcategory: "component-libraries",
        tags: ["shadcn", "registry", "react"],
        framework: "react",
        resource_type: "registry",
        website_url: r.homepage!,
        install_command: `npx shadcn@latest add ${r.name}/<component>`,
        license: null,
        pricing: "unknown",
        meta: { registry_url: r.url ?? null, health: r.health?.status ?? null, health_score: r.health?.score ?? null },
        source_hash: sha1(JSON.stringify([r.homepage, r.url, r.description, r.health?.status])),
      };
    });
    const counts = add(zero(), await upsertResources("shadcn-registries", rows));
    counts.removed += await rpc<number>("library_mark_removed", { p_source: "shadcn-registries", p_seen: valid.map((r) => r.name) });
    return { version: sha1(JSON.stringify(valid.map((r) => r.name))).slice(0, 12), counts };
  },
};
