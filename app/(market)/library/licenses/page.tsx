import type { Metadata } from "next";
import { getIconSets, getOverview } from "@/lib/library/data";
import { LibHead } from "@/components/library/Head";

export const metadata: Metadata = { title: "Licenses and attribution · Library" };

export default async function LicensesPage() {
  const [o, sets] = await Promise.all([getOverview(), getIconSets()]);
  const fullSets = sets.filter((s) => s.imported > 0);
  return (
    <>
      <LibHead loop="licenses" crumbs={[{ href: "/library", label: "Library" }, { label: "Licenses" }]} title="Licenses and attribution" lead="Everything in the library comes from public open-source projects. Each item keeps its original license and credit; check it before you ship." />
      <div className="mk-wrap lib-prose">
        <h2 className="lib-sub">Sources</h2>
        <table className="lib-table">
          <thead><tr><th>Source</th><th>License</th><th>Attribution</th><th>Last sync</th></tr></thead>
          <tbody>
            {o.sources.map((s) => (
              <tr key={s.id}>
                <td><a className="mk-link" href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a></td>
                <td>{s.license_url ? <a className="mk-link" href={s.license_url} target="_blank" rel="noopener noreferrer">{s.license ?? "see source"}</a> : s.license ?? "Per item"}</td>
                <td>{s.attribution ?? "—"}</td>
                <td>{s.last_synced_at ? new Date(s.last_synced_at).toISOString().slice(0, 10) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2 className="lib-sub">Icon sets</h2>
        <table className="lib-table">
          <thead><tr><th>Set</th><th>Author</th><th>License</th><th>Icons</th></tr></thead>
          <tbody>
            {fullSets.map((s) => (
              <tr key={s.prefix}>
                <td>{s.name}</td>
                <td>{s.author_url ? <a className="mk-link" href={s.author_url} target="_blank" rel="noopener noreferrer">{s.author}</a> : s.author}</td>
                <td>{s.license_url ? <a className="mk-link" href={s.license_url} target="_blank" rel="noopener noreferrer">{s.license_spdx ?? s.license}</a> : s.license_spdx ?? s.license}</td>
                <td>{s.imported.toLocaleString("en")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="lib-muted">Third-party component registries are listed as links only; their code stays on their own sites under their own terms. Trademarks belong to their owners.</p>
      </div>
    </>
  );
}
