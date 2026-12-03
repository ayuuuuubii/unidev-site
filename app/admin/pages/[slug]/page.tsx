import Link from "next/link";
import { notFound } from "next/navigation";
import type { Data } from "@puckeditor/core";
import { requireAdmin } from "@/lib/admin";
import { getCategories, getProducts } from "@/lib/market";
import { getSettings } from "@/lib/site";
import { DEFAULT_HOME } from "@/lib/blocks";
import { fontVars } from "@/lib/fonts";
import { PageEditor } from "@/components/admin/PageEditor";
import { saveOther } from "../actions";

export const metadata = { title: "Edit page" };

export default async function EditPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const [{ slug }, sp, { supabase }] = await Promise.all([params, searchParams, requireAdmin()]);
  const { data: row } = await supabase.from("pages").select("slug,title,kind,data,url,html,published").eq("slug", slug).maybeSingle();
  if (!row && slug !== "home") notFound();
  const page = row ?? { slug: "home", title: "Home", kind: "blocks", data: DEFAULT_HOME, url: null, html: null, published: false };

  if (page.kind === "blocks") {
    const [products, categories, { texts }] = await Promise.all([getProducts(), getCategories(), getSettings()]);
    const data = (page.data && (page.data as Data).content?.length ? page.data : slug === "home" ? DEFAULT_HOME : page.data ?? { root: { props: {} }, content: [] }) as Data;
    return <PageEditor slug={page.slug} title={page.title} data={data} meta={{ products, categories, texts }} fontClass={fontVars} liveHref={slug === "home" ? "/" : `/p/${slug}`} />;
  }

  const external = page.kind === "external";
  return (
    <>
      <header className="ad-head">
        <div><h1>{page.title}</h1><p>{external ? "A page published with Framer or Figma Sites, shown at your own address." : "Your own HTML, shown as a full page."}</p></div>
        <Link className="mk-btn mk-btn-line mk-btn-sm" href="/admin/pages">All pages</Link>
      </header>
      {sp.saved && <div className="ad-ok" role="status">Saved.</div>}
      {sp.error && <div className="ad-bad" role="alert">{sp.error}</div>}
      <form action={saveOther} className="ad-form">
        <input type="hidden" name="slug" value={page.slug} />
        <section className="ad-card">
          <label className="ad-field"><span>Title</span><input name="title" defaultValue={page.title} /></label>
          {external ? (
            <label className="ad-field"><span>Published page address</span><input name="url" defaultValue={page.url ?? ""} placeholder="https://your-site.framer.website/promo" /><small>In Framer: Publish, copy the page link. In Figma Sites: Publish, copy the site link.</small></label>
          ) : (
            <label className="ad-field"><span>HTML</span><textarea name="html" defaultValue={page.html ?? ""} rows={18} style={{ fontFamily: "ui-monospace, monospace", fontSize: 13 }} placeholder="<!doctype html>…" /></label>
          )}
          <label className="ad-check"><input type="checkbox" name="published" defaultChecked={page.published} /> Live on the site</label>
          <p className="ad-muted">Address on your site: <a className="mk-link" href={`/l/${page.slug}`} target="_blank" rel="noreferrer">unidev.online/l/{page.slug}</a></p>
        </section>
        <div className="ad-actions"><button className="mk-btn mk-btn-ink mk-btn-lg">Save</button></div>
      </form>
    </>
  );
}
