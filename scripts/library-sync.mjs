// Runs library imports through the site's sync route: `npm run import:icons`, `npm run sync:all`, ...
// Local: start `npm run dev` first. Remote: LIBRARY_SYNC_URL=https://your-site CRON_SECRET=... npm run sync:all
const source = process.argv[2] ?? "all";
const force = process.argv.includes("--force");
const base = (process.env.LIBRARY_SYNC_URL ?? "http://localhost:3000").replace(/\/$/, "");
const headers = process.env.CRON_SECRET ? { authorization: `Bearer ${process.env.CRON_SECRET}` } : {};
const t = Date.now();
const res = await fetch(`${base}/api/library/sync?source=${encodeURIComponent(source)}${force ? "&force=1" : ""}`, { headers, signal: AbortSignal.timeout(900_000) });
const body = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
if (body.error) { console.error(`Sync failed: ${body.error}`); process.exit(1); }
for (const r of body.results) {
  const c = r.counts ? `+${r.counts.inserted} new, ${r.counts.updated} updated, ${r.counts.unchanged} unchanged, ${r.counts.removed} removed, ${r.counts.failed} failed` : "";
  console.log(`${r.status.padEnd(7)} ${r.source.padEnd(18)} ${c}${r.error ? ` ${r.error}` : ""}${r.notes ? ` (${r.notes.join("; ")})` : ""}`);
}
console.log(`Done in ${Math.round((Date.now() - t) / 1000)} s`);
process.exit(body.results.some((r) => r.status === "failed") ? 1 : 0);
