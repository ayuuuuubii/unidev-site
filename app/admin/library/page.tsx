import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { rpc } from "@/lib/library/core";
import { DAILY_BATCHES } from "@/lib/library/run";
import { addRegistry, setSourceEnabled, syncSource } from "./actions";

export const metadata = { title: "Library" };

type Run = { id: number; source_id?: string; started_at: string; finished_at: string | null; status: string; version: string | null; inserted: number; updated: number; unchanged: number; removed: number; failed: number; error: string | null };
type Src = { id: string; name: string; kind: string; url: string; license: string | null; enabled: boolean; custom: boolean; last_synced_at: string | null; last_status: string | null; live: number; removed: number; last_run: Run | null };
type Overview = { sources: Src[]; runs: Run[]; storage: { database_bytes: number; library_bytes: number }; totals: Record<string, number> };

const mb = (b: number) => `${(b / 1024 / 1024).toFixed(1)} MB`;
const when = (d: string | null) => (d ? new Date(d).toISOString().replace("T", " ").slice(0, 16) + " UTC" : "never");

export default async function AdminLibrary({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const [, sp] = await Promise.all([requireAdmin("/admin/library"), searchParams]);
  const o = await rpc<Overview>("library_admin_overview", {});
  const t = o.totals;
  return (
    <>
      <header className="ad-head"><div><h1>Library</h1><p>Sources, daily sync and storage of the design &amp; dev library. <Link className="mk-link" href="/library" target="_blank">Open the library</Link></p></div></header>
      {sp.ok && <div className="ad-ok" role="status">{sp.ok}</div>}
      {sp.error && <div className="ad-bad" role="alert">{sp.error}</div>}
      <div className="ad-stats">
        <div className="ad-stat"><span>Resources</span><strong>{t.resources?.toLocaleString("en")}</strong></div>
        <div className="ad-stat"><span>Icons · fonts · colors</span><strong>{t.icons?.toLocaleString("en")} · {t.fonts?.toLocaleString("en")} · {t.colors?.toLocaleString("en")}</strong></div>
        <div className="ad-stat"><span>Library storage</span><strong>{mb(o.storage.library_bytes)}</strong></div>
        <div className="ad-stat"><span>Whole database</span><strong>{mb(o.storage.database_bytes)}</strong></div>
      </div>

      <section className="ad-card">
        <h2>Sources</h2>
        <p className="ad-muted">The daily cron (04:15 UTC) runs one batch a day in rotation: {DAILY_BATCHES.map((b, i) => `${i + 1}) ${b.join(", ")}`).join(" · ")}. Unchanged sources finish in seconds.</p>
        <div className="ad-wrap-table"><table className="ad-table">
          <thead><tr><th>Source</th><th>License</th><th>Live items</th><th>Last sync</th><th>Last run</th><th></th></tr></thead>
          <tbody>
            {o.sources.map((s) => (
              <tr key={s.id}>
                <td><a className="mk-link" href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a><br /><small className="ad-muted">{s.id}{s.custom ? " · added by admin" : ""}</small></td>
                <td>{s.license ?? "per item"}</td>
                <td>{s.live.toLocaleString("en")}{s.removed ? <small className="ad-muted"> ({s.removed} removed)</small> : null}</td>
                <td>{when(s.last_synced_at)}</td>
                <td>{s.last_run ? <><span className={s.last_run.status === "ok" ? "ad-pill is-on" : "ad-pill"}>{s.last_run.status}</span> <small className="ad-muted">+{s.last_run.inserted} ~{s.last_run.updated} −{s.last_run.removed}{s.last_run.failed ? ` · ${s.last_run.failed} failed` : ""}</small></> : "—"}{!s.enabled && <> <span className="ad-pill">disabled</span></>}</td>
                <td>
                  <div className="ad-actions">
                    {["iconify", "fontsource", "color-names"].includes(s.id) || s.kind !== "api" || s.id === "github-topics" ? (
                      <form action={syncSource}><input type="hidden" name="id" value={s.id} /><button className="mk-btn mk-btn-line mk-btn-sm" disabled={!s.enabled}>Sync now</button></form>
                    ) : null}
                    <form action={setSourceEnabled}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="enabled" value={s.enabled ? "0" : "1"} /><button className="mk-btn mk-btn-line mk-btn-sm">{s.enabled ? "Disable" : "Enable"}</button></form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>

      <section className="ad-card">
        <h2>Add a component registry</h2>
        <p className="ad-muted">Any shadcn-compatible registry (a public <code>registry.json</code> with one JSON per item). Only add libraries whose repository has an open-source license, and pick that license below. The URL is checked before anything is fetched: https only, public hostnames only, no redirects to private addresses, 5 MB and 15 s limits.</p>
        <form action={addRegistry} className="ad-form">
          <div className="ad-grid2">
            <label className="ad-field"><span>Name</span><input name="name" required maxLength={80} placeholder="Acme UI" /></label>
            <label className="ad-field"><span>Author</span><input name="author" maxLength={80} placeholder="Acme" /></label>
            <label className="ad-field"><span>registry.json URL</span><input name="index" type="url" required placeholder="https://example.com/r/registry.json" /></label>
            <label className="ad-field"><span>Website</span><input name="site" type="url" required placeholder="https://example.com" /></label>
            <label className="ad-field"><span>License</span>
              <select name="license" required defaultValue=""><option value="" disabled>Choose…</option>{["MIT", "Apache-2.0", "BSD-3-Clause", "BSD-2-Clause", "ISC", "MPL-2.0", "CC0-1.0", "Unlicense"].map((l) => <option key={l}>{l}</option>)}</select>
            </label>
            <label className="ad-field"><span>Framework</span><select name="framework" defaultValue="react"><option value="react">React</option><option value="vue">Vue</option></select></label>
          </div>
          <div><button className="mk-btn mk-btn-ink mk-btn-sm">Check and add</button></div>
        </form>
      </section>

      <section className="ad-card">
        <h2>Recent sync runs</h2>
        <div className="ad-wrap-table"><table className="ad-table">
          <thead><tr><th>Started</th><th>Source</th><th>Status</th><th>New</th><th>Updated</th><th>Unchanged</th><th>Removed</th><th>Failed</th><th>Error</th></tr></thead>
          <tbody>{o.runs.map((r) => (
            <tr key={r.id}><td>{when(r.started_at)}</td><td>{r.source_id}</td><td><span className={r.status === "ok" ? "ad-pill is-on" : "ad-pill"}>{r.status}</span></td><td>{r.inserted}</td><td>{r.updated}</td><td>{r.unchanged}</td><td>{r.removed}</td><td>{r.failed}</td><td><small>{r.error?.slice(0, 120)}</small></td></tr>
          ))}</tbody>
        </table></div>
      </section>
    </>
  );
}
