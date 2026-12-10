import "server-only";
import { log, rpc, type Counts, type Importer } from "./core";
import { uiverse } from "./importers/uiverse";
import { shadcn, shadcnRegistries } from "./importers/shadcn";
import { colorNames, fontsource, iconify } from "./importers/assets";

/** Every source the library imports, in sync order. Groups match the npm scripts. */
export const IMPORTERS: Importer[] = [uiverse, shadcn, shadcnRegistries, iconify, fontsource, colorNames];
export const GROUPS: Record<string, string[]> = {
  all: IMPORTERS.map((i) => i.source.id),
  components: ["uiverse", "shadcn"],
  resources: ["shadcn-registries"],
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

export async function runGroup(name: string, force = false) {
  const ids = GROUPS[name] ?? (IMPORTERS.some((i) => i.source.id === name) ? [name] : null);
  if (!ids) throw new Error(`Unknown source or group: ${name}`);
  const results: RunResult[] = [];
  for (const id of ids) results.push(await runSource(IMPORTERS.find((i) => i.source.id === id)!, force));
  return results;
}
