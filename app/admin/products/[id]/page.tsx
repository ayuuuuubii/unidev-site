import Link from "next/link";
import { FigmaIcon } from "@/components/market/FigmaIcon";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { GalleryInput, ImageInput, ZipInput } from "@/components/admin/Upload";
import { saveProduct } from "../actions";

export const metadata = { title: "Edit product" };

type Row = {
  id: string; slug: string; title: string; tagline: string; description: string; category_slug: string; kind: string;
  price_cents: number; compare_cents: number | null; is_free: boolean; featured: boolean; status: string; sort: number;
  version: string; demo_url: string | null; cover: string; gallery: string[]; formats: string[];
  includes: string[]; compatibility: string[]; requirements: string[]; changelog: string | null;
};

const EMPTY: Row = {
  id: "", slug: "", title: "", tagline: "", description: "", category_slug: "", kind: "web", price_cents: 0, compare_cents: null,
  is_free: false, featured: false, status: "published", sort: 100, version: "1.0.0", demo_url: "", cover: "", gallery: [], formats: ["zip"],
  includes: [], compatibility: [], requirements: [], changelog: "",
};

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const [{ id }, sp, { supabase }] = await Promise.all([params, searchParams, requireAdmin()]);
  const isNew = id === "new";
  const [{ data: cats }, prod, files] = await Promise.all([
    supabase.from("categories").select("slug,name").order("sort"),
    isNew ? Promise.resolve({ data: EMPTY }) : supabase.from("products").select("*").eq("id", id).maybeSingle(),
    isNew ? Promise.resolve({ data: null }) : supabase.from("product_files").select("zip_storage_key,figma_url").eq("product_id", id).maybeSingle(),
  ]);
  const p = prod.data as Row | null;
  if (!p) notFound();
  const f = (files.data ?? {}) as { zip_storage_key?: string | null; figma_url?: string | null };
  const dollars = (c: number | null) => (c ? (c / 100).toFixed(2) : "");

  return (
    <>
      <header className="ad-head">
        <div><h1>{isNew ? "New product" : p.title}</h1><p>{isNew ? "Fill this in, then press Save. You can hide it until it's ready." : <>Live at <a className="mk-link" href={`/product/${p.slug}`} target="_blank" rel="noreferrer">/product/{p.slug}</a></>}</p></div>
        <Link className="mk-btn mk-btn-line mk-btn-sm" href="/admin/products">All products</Link>
      </header>
      {sp.saved && <div className="ad-ok" role="status">Saved. The site shows the change now.</div>}
      {sp.error && <div className="ad-bad" role="alert">{sp.error}</div>}

      <form action={saveProduct} className="ad-form">
        <input type="hidden" name="id" value={p.id} />
        <section className="ad-card">
          <h2>Basics</h2>
          <div className="ad-grid2">
            <label className="ad-field"><span>Title</span><input name="title" defaultValue={p.title} required /></label>
            <label className="ad-field"><span>Address (slug)</span><input name="slug" defaultValue={p.slug} required pattern="[a-z0-9][a-z0-9\-]{1,79}" /><small>unidev.online/product/<b>this-part</b></small></label>
          </div>
          <label className="ad-field"><span>Tagline</span><input name="tagline" defaultValue={p.tagline} /></label>
          <label className="ad-field"><span>Description</span><textarea name="description" defaultValue={p.description} rows={6} /></label>
          <div className="ad-grid3">
            <label className="ad-field"><span>Category</span>
              <select name="category_slug" defaultValue={p.category_slug} required>
                <option value="" disabled>Choose…</option>
                {(cats ?? []).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
            </label>
            <label className="ad-field"><span>Type</span>
              <select name="kind" defaultValue={p.kind}><option value="mobile">Mobile app (iOS + Android)</option><option value="web">Website</option><option value="dashboard">Dashboard</option></select>
            </label>
            <label className="ad-field"><span>Version</span><input name="version" defaultValue={p.version} /></label>
          </div>
        </section>

        <section className="ad-card">
          <h2>Price & visibility</h2>
          <div className="ad-grid3">
            <label className="ad-field"><span>Price (USD)</span><input name="price" inputMode="decimal" defaultValue={dollars(p.price_cents)} placeholder="29.00" /></label>
            <label className="ad-field"><span>Old price, crossed out (optional)</span><input name="compare" inputMode="decimal" defaultValue={dollars(p.compare_cents)} /></label>
            <label className="ad-field"><span>Order on the site</span><input name="sort" type="number" defaultValue={p.sort} /><small>Smaller shows first</small></label>
          </div>
          <div className="ad-actions">
            <label className="ad-check"><input type="checkbox" name="published" defaultChecked={p.status === "published"} /> Visible on the site</label>
            <label className="ad-check"><input type="checkbox" name="featured" defaultChecked={p.featured} /> Featured</label>
            <label className="ad-check"><input type="checkbox" name="is_free" defaultChecked={p.is_free} /> Free product</label>
          </div>
        </section>

        <section className="ad-card">
          <h2>Pictures & demo</h2>
          <ImageInput name="cover" value={p.cover} label="Cover image (shown on cards)" />
          <div className="ad-field"><span>Gallery (screens shown on the product page)</span><GalleryInput name="gallery" value={p.gallery} /></div>
          <label className="ad-field"><span>Live demo link</span><input name="demo_url" defaultValue={p.demo_url ?? ""} placeholder="https://… or /demos/…" /></label>
        </section>

        <section className="ad-card">
          <h2>Files customers get</h2>
          <div className="ad-actions">
            <label className="ad-check"><input type="checkbox" name="format_zip" defaultChecked={p.formats.includes("zip")} /> ZIP (code)</label>
            <label className="ad-check"><input type="checkbox" name="format_figma" defaultChecked={p.formats.includes("figma")} /> <FigmaIcon className="mk-inline-logo" /> Figma file</label>
          </div>
          <div className="ad-field"><span>ZIP package</span><ZipInput name="zip_key" value={f.zip_storage_key ?? ""} /></div>
          <label className="ad-field"><span><FigmaIcon className="mk-inline-logo" /> Figma link (customers duplicate it)</span><input name="figma_url" defaultValue={f.figma_url ?? ""} placeholder="https://www.figma.com/community/file/…" /></label>
        </section>

        <section className="ad-card">
          <h2>Details (one per line)</h2>
          <div className="ad-grid3">
            <label className="ad-field"><span>What&apos;s included</span><textarea name="includes" defaultValue={p.includes.join("\n")} /></label>
            <label className="ad-field"><span>Compatibility</span><textarea name="compatibility" defaultValue={p.compatibility.join("\n")} /></label>
            <label className="ad-field"><span>Requirements</span><textarea name="requirements" defaultValue={p.requirements.join("\n")} /></label>
          </div>
          <label className="ad-field"><span>Changelog</span><textarea name="changelog" defaultValue={p.changelog ?? ""} rows={3} /></label>
        </section>

        <div className="ad-actions"><button className="mk-btn mk-btn-ink mk-btn-lg">Save product</button></div>
      </form>
    </>
  );
}
