import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { shortDate } from "@/lib/format";
import { createPage, deletePage, setPublished } from "./actions";

export const metadata = { title: "Pages & builder" };

const KIND = { blocks: "Page builder", external: "Framer / Figma Sites link", html: "Pasted HTML" } as const;
const href = (slug: string, kind: string) => (slug === "home" ? "/" : kind === "blocks" ? `/p/${slug}` : `/l/${slug}`);

export default async function Pages({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ supabase }, sp] = await Promise.all([requireAdmin(), searchParams]);
  const { data } = await supabase.from("pages").select("slug,title,kind,published,updated_at").order("updated_at", { ascending: false });
  // The home page is edited in /editor; an old builder copy of it is not shown here.
  const pages = (data ?? []).filter((p) => p.slug !== "home");

  return (
    <>
      <header className="ad-head"><div><h1>Pages & builder</h1><p>Drag-and-drop pages built from the site&apos;s sections, pages designed in Framer or Figma, or your own HTML.</p></div></header>
      {sp.error && <div className="ad-bad" role="alert">{sp.error}</div>}

      <section className="ad-card">
        <h2>Home page</h2>
        <p className="ad-muted">The home page has its own live editor: click any text, photo or section on the real page, change it, then publish.</p>
        <div className="ad-actions"><a className="mk-btn mk-btn-ink mk-btn-sm" href="/editor">Edit the home page</a></div>
      </section>

      <section className="ad-card">
        <h2>New page</h2>
        <form action={createPage} className="ad-grid3" style={{ alignItems: "end" }}>
          <label className="ad-field"><span>Title</span><input name="title" placeholder="Black Friday" required /></label>
          <label className="ad-field"><span>Address</span><input name="slug" placeholder="black-friday" required pattern="[a-z0-9][a-z0-9\-]{0,59}" /></label>
          <label className="ad-field"><span>Made with</span>
            <select name="kind" defaultValue="blocks">
              <option value="blocks">Page builder (drag & drop)</option>
              <option value="external">Framer or Figma Sites (link)</option>
              <option value="html">HTML (paste code)</option>
            </select>
          </label>
          <div className="ad-actions"><button className="mk-btn mk-btn-ink">Create page</button></div>
        </form>
      </section>

      <section className="ad-card">
        <h2>All pages</h2>
        {pages.length === 0 ? <p className="ad-muted">No pages yet.</p> : (
          <div className="ad-wrap-table"><table className="ad-table">
            <thead><tr><th>Page</th><th>Made with</th><th>Status</th><th>Changed</th><th /></tr></thead>
            <tbody>
              {pages.map((p) => (
                <tr key={p.slug}>
                  <td><strong>{p.title}</strong><br /><a className="mk-link" href={href(p.slug, p.kind)} target="_blank" rel="noreferrer"><small>{href(p.slug, p.kind)}</small></a></td>
                  <td>{KIND[p.kind as keyof typeof KIND]}</td>
                  <td><span className={p.published ? "ad-pill is-on" : "ad-pill"}>{p.published ? "Live" : "Draft"}</span></td>
                  <td>{shortDate(p.updated_at)}</td>
                  <td>
                    <div className="ad-actions">
                      <Link className="mk-link" href={`/admin/pages/${p.slug}`}>Edit</Link>
                      <form action={setPublished}><input type="hidden" name="slug" value={p.slug} /><input type="hidden" name="published" value={p.published ? "0" : "1"} /><button className="mk-link" style={{ background: "none", border: 0, cursor: "pointer" }}>{p.published ? "Unpublish" : "Publish"}</button></form>
                      <form action={deletePage}><input type="hidden" name="slug" value={p.slug} /><button className="mk-link" style={{ background: "none", border: 0, cursor: "pointer", color: "var(--mk-danger)" }}>Delete</button></form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
