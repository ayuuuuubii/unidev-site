import "server-only";
import { log, rpc, type Counts, type Importer } from "./core";
import { uiverse } from "./importers/uiverse";
import { shadcn, shadcnRegistries } from "./importers/shadcn";
import { colorNames, fontsource, iconify } from "./importers/assets";
import { hyperui } from "./importers/hyperui";
import { flowbite } from "./importers/flowbite";
import { githubTopics } from "./importers/github-topics";
import { customRegistryImporter, REGISTRY_IMPORTERS, type CustomRegistry } from "./importers/registries";
import { prepareAi } from "./ai/prepare";

/** Every source the library imports, in sync order. Groups match the npm scripts. */
export const IMPORTERS: Importer[] = [uiverse, shadcn, hyperui, flowbite, ...REGISTRY_IMPORTERS, shadcnRegistries, githubTopics, iconify, fontsource, colorNames];
export const GROUPS: Record<string, string[]> = {
  all: IMPORTERS.map((i) => i.source.id),
  components: ["uiverse", "shadcn", "hyperui", "flowbite", ...REGISTRY_IMPORTERS.map((i) => i.source.id)],
  registries: REGISTRY_IMPORTERS.map((i) => i.source.id),
  resources: ["shadcn-registries", "github-topics"],
  icons: ["iconify"],
  fonts: ["fontsource"],
  colors: ["color-names"],
};

export type RunResult = { source: string; status: "ok" | "failed" | "skipped"; version?: string; counts?: Counts; notes?: string[]; error?: string; ms: number };

/** Runs one source: records the run, imports, and closes the run with its counts or its error. */
export async function runSource(imp: Importer, force = false): Promise<RunResult> {
  const t = Date.now();
  const id = imp.source.id;
  await rpc("library_upsert_source", { p: imp.source });
  const state = await rpc<{ enabled: boolean; last_version: string | null } | null>("library_source_state", { p_source: id });
  if (state && !state.enabled) return { source: id, status: "skipped", notes: ["Source disabled"], ms: Date.now() - t };
  const run = await rpc<number>("library_sync_start", { p_source: id, p_version: null });
  try {
    const out = await imp.run({ force, lastVersion: state?.last_version ?? null });
    const status = out.counts.failed ? "partial" : "ok";
    await rpc("library_sync_finish", { p_run: run, p_status: status, p_counts: out.counts, p_error: out.counts.failed ? `${out.counts.failed} items failed` : null });
    // The version is only recorded on a clean run, so a partial run is retried in full next time.
    if (status === "ok") await rpc("library_set_version", { p_run: run, p_version: out.version });
    log(id, `${status} ${JSON.stringify(out.counts)} in ${Date.now() - t} ms`);
    return { source: id, status: status === "ok" ? "ok" : "failed", version: out.version, counts: out.counts, notes: out.notes, ms: Date.now() - t };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await rpc("library_sync_finish", { p_run: run, p_status: "failed", p_counts: {}, p_error: msg }).catch(() => {});
    log(id, `failed: ${msg}`);
    return { source: id, status: "failed", error: msg, ms: Date.now() - t };
  }
}

/**
 * The daily cron runs one batch per day, in rotation, so every run stays well under the 300 s function limit.
 * Each source is still incremental (unchanged repositories and registries are skipped in seconds).
 */
export const DAILY_BATCHES: string[][] = [
  ["uiverse", "shadcn", "hyperui", "flowbite", "ai"],
  ["registries", "ai"],
  ["github-topics"],
  ["shadcn-registries", "fontsource", "color-names", "custom"],
  ["iconify"],
];

/** Built-in importers plus the registries admins added (read from the database each run). */
async function allImporters(): Promise<Importer[]> {
  const custom = await rpc<CustomRegistry[]>("library_custom_sources", {}).catch(() => []);
  return [...IMPORTERS, ...custom.map(customRegistryImporter).filter((i): i is Importer => Boolean(i))];
}

function expand(name: string, all: Importer[], day = new Date()): string[] | null {
  if (name === "daily") {
    const dayIndex = Math.floor(day.getTime() / 86_400_000);
    return DAILY_BATCHES[dayIndex % DAILY_BATCHES.length]!.flatMap((n) => expand(n, all, day) ?? []);
  }
  if (name === "ai") return ["ai"];
  if (name === "custom") return all.filter((i) => i.source.config?.custom).map((i) => i.source.id);
  if (name === "all") return all.map((i) => i.source.id);
  if (GROUPS[name]) return GROUPS[name]!;
  return all.some((i) => i.source.id === name) ? [name] : null;
}

/** The AI preparation step (scores and screen-ready code for new or changed components). */
async function runAi(): Promise<RunResult> {
  const t = Date.now();
  try {
    const r = await prepareAi(undefined, 200_000);
    return { source: "ai", status: "ok", counts: { inserted: r.prepared, updated: 0, unchanged: 0, removed: 0, failed: 0 }, notes: [`${r.code} code, ${r.reference} reference, ${r.none} not usable${r.done ? "" : ", more left for the next run"}`], ms: Date.now() - t };
  } catch (e) {
    return { source: "ai", status: "failed", error: e instanceof Error ? e.message : String(e), ms: Date.now() - t };
  }
}

export async function runGroup(name: string, force = false) {
  if (name === "ai") return [await runAi()];
  const all = await allImporters();
  const ids = expand(name, all);
  if (!ids) throw new Error(`Unknown source or group: ${name}`);
  const results: RunResult[] = [];
  for (const id of ids) results.push(id === "ai" ? await runAi() : await runSource(all.find((i) => i.source.id === id)!, force));
  return results;
}
