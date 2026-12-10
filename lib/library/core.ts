import "server-only";
import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Shared plumbing for the library importers: polite HTTP with retries, hashing, batching, the database calls
 * (all through the locked-down public.library_* functions) and progress logging.
 * External content is treated as data only: it is parsed and stored, never executed.
 */

export type Counts = { inserted: number; updated: number; unchanged: number; removed: number; failed: number };
export const zero = (): Counts => ({ inserted: 0, updated: 0, unchanged: 0, removed: 0, failed: 0 });
export function add(a: Counts, b: Partial<Counts>) {
  for (const k of Object.keys(a) as (keyof Counts)[]) a[k] += b[k] ?? 0;
  return a;
}

export const sha1 = (s: string) => createHash("sha1").update(s).digest("hex");
export const log = (source: string, msg: string) => console.log(`[library:${source}] ${msg}`);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const UA = "uniDev-Library-Importer/1.0 (+https://www.unidev.online/library)";

/** GET with timeout, retries with backoff on network errors, 429 and 5xx, and GitHub rate-limit waits. */
export async function fetchText(url: string, opts: { tries?: number; timeoutMs?: number } = {}): Promise<string> {
  const tries = opts.tries ?? 4;
  const headers: Record<string, string> = { "user-agent": UA, accept: "application/json, text/plain, */*" };
  if (url.startsWith("https://api.github.com/") && process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(opts.timeoutMs ?? 30_000), redirect: "follow" });
      if (res.ok) return await res.text();
      const remaining = res.headers.get("x-ratelimit-remaining");
      if (res.status === 403 && remaining === "0") throw new Error(`GitHub rate limit reached (set GITHUB_TOKEN). ${url}`);
      if (res.status === 429 || res.status >= 500) {
        const wait = Number(res.headers.get("retry-after")) * 1000 || 800 * 2 ** i;
        last = new Error(`HTTP ${res.status} ${url}`);
        await sleep(Math.min(wait, 15_000));
        continue;
      }
      throw new Error(`HTTP ${res.status} ${url}`);
    } catch (e) {
      last = e;
      if (e instanceof Error && /rate limit|HTTP 4\d\d/.test(e.message)) throw e;
      await sleep(600 * 2 ** i);
    }
  }
  throw last instanceof Error ? last : new Error(String(last));
}

export async function fetchJson<T>(url: string, opts?: { tries?: number; timeoutMs?: number }): Promise<T> {
  return JSON.parse(await fetchText(url, opts)) as T;
}

/** Latest commit of a GitHub branch (the source version recorded on each sync). */
export async function headCommit(repo: string, branch: string) {
  const j = await fetchJson<{ sha: string }>(`https://api.github.com/repos/${repo}/commits/${branch}`);
  return j.sha;
}

/** Runs fn over items with at most n at a time; failures are collected, not thrown. */
export async function pool<T, R>(items: T[], n: number, fn: (item: T) => Promise<R>) {
  const out: (R | undefined)[] = new Array(items.length);
  const errors: { item: T; error: string }[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      try { out[i] = await fn(items[i]!); } catch (e) { errors.push({ item: items[i]!, error: e instanceof Error ? e.message : String(e) }); }
    }
  }));
  return { results: out, errors };
}

export function chunks<T>(arr: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabaseAdmin().rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T;
}

export const slugify = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);

export const titleCase = (s: string) => s.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim().replace(/\b\w/g, (c) => c.toUpperCase());

export const fileKind = (path: string) => {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  return ({ tsx: "tsx", ts: "ts", jsx: "jsx", js: "js", mjs: "js", vue: "vue", css: "css", html: "html", json: "json", svelte: "svelte" } as Record<string, string>)[ext] ?? "text";
};

/** One row as the database expects it (public.library_upsert_resources). */
export type ResourceRow = {
  external_id: string;
  slug: string;
  title: string;
  description?: string | null;
  category: string;
  subcategory?: string | null;
  tags?: string[];
  framework?: string | null;
  language?: string | null;
  resource_type: string;
  preview_image?: string | null;
  preview_url?: string | null;
  website_url?: string | null;
  github_url?: string | null;
  documentation_url?: string | null;
  install_command?: string | null;
  author?: string | null;
  author_url?: string | null;
  license?: string | null;
  attribution?: string | null;
  pricing?: string;
  github_stars?: number | null;
  downloads?: number | null;
  renderable?: boolean;
  meta?: Record<string, unknown>;
  source_hash: string;
  files?: { path: string; kind: string; content: string }[];
};

/** Upserts rows in batches sized by payload, so a batch never gets too large for one call. */
export async function upsertResources(source: string, rows: ResourceRow[], maxBytes = 900_000) {
  const counts = zero();
  // One row per external id, and slugs unique within the run (the database also enforces it).
  const byId = new Map(rows.map((r) => [r.external_id, r]));
  const slugs = new Set<string>();
  rows = [...byId.values()].map((r) => {
    let slug = r.slug || "item";
    for (let i = 2; slugs.has(slug); i++) slug = `${r.slug}-${i}`;
    slugs.add(slug);
    return slug === r.slug ? r : { ...r, slug };
  });
  let batch: ResourceRow[] = [];
  let bytes = 0;
  const flush = async () => {
    if (!batch.length) return;
    add(counts, await rpc<Partial<Counts>>("library_upsert_resources", { p_source: source, p_rows: batch }));
    batch = [];
    bytes = 0;
  };
  for (const r of rows) {
    const size = JSON.stringify(r).length;
    if (bytes + size > maxBytes) await flush();
    batch.push(r);
    bytes += size;
  }
  await flush();
  return counts;
}

export type SourceDef = {
  id: string;
  name: string;
  kind: "github" | "api" | "registry";
  url: string;
  repo?: string;
  license?: string;
  license_url?: string;
  attribution?: string;
  config?: Record<string, unknown>;
};

export type Importer = { source: SourceDef; run: (ctx: { force: boolean; lastVersion: string | null }) => Promise<{ version: string; counts: Counts; notes?: string[] }> };
