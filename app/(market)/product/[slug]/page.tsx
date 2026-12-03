import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronRight, Download, RefreshCw, ShieldCheck } from "lucide-react";
import { ClaudeIcon } from "@/components/market/ClaudeIcon";
import { getCategories, getProduct, getProducts, relatedTo } from "@/lib/market";
import { formatList, money, shortDate } from "@/lib/format";
import { toneOf } from "@/lib/tones";
import { FigmaIcon } from "@/components/market/FigmaIcon";
import { Gallery } from "@/components/market/Gallery";
import { ProductCard } from "@/components/market/ProductCard";
import { AddToCart, BuyNow, HeartButton, OpenDemo } from "@/components/market/Actions";

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return {};
  return { title: p.title, description: p.tagline, openGraph: { title: p.title, description: p.tagline, images: [p.cover] } };
}

const KIND = { mobile: "Mobile app design", web: "Website template", dashboard: "Dashboard template" } as const;

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="mk-wrap mk-skel" aria-busy="true" />}>
      <ProductBody params={params} />
    </Suspense>
  );
}

async function ProductBody({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [p, all, categories] = await Promise.all([getProduct(slug), getProducts(), getCategories()]);
  if (!p) notFound();
  const cat = categories.find((c) => c.slug === p.category_slug);
  const shots = [p.cover, ...p.gallery.filter((g) => g !== p.cover)];
  const related = relatedTo(p, all);
  const hasFigma = p.formats.includes("figma");

  return (
    <>
      <div className="mk-wrap">
        <nav className="mk-crumbs" aria-label="Breadcrumb" style={{ paddingTop: 24 }}>
          <Link href="/">Home</Link>
          <ChevronRight aria-hidden="true" />
          <Link href={`/category/${p.category_slug}`}>{cat?.name}</Link>
          <ChevronRight aria-hidden="true" />
          <span aria-current="page">{p.title}</span>
        </nav>

        <div className="mk-pdp">
          <Gallery title={p.title} kind={p.kind} shots={shots} tone={toneOf(p.slug)} />

          <aside className="mk-buybox" aria-label="Buy">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start" }}>
              <span className="mk-formats">
                <span className={p.is_free ? "mk-chip mk-chip-free" : "mk-chip"}>{p.is_free ? "Free" : cat?.name}</span>
                {p.formats.map((f) => <span key={f} className="mk-chip mk-chip-line">{f === "zip" ? "ZIP" : "Figma"}</span>)}
              </span>
              <HeartButton productId={p.id} title={p.title} />
            </div>
            <h1>{p.title}</h1>
            <p className="mk-muted">{p.tagline}</p>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <span className={p.is_free ? "mk-price is-free" : "mk-price"}>
                {p.compare_cents ? <s>{money(p.compare_cents)}</s> : null}
                {money(p.price_cents, p.currency)}
              </span>
              {!p.is_free && <span className="mk-muted mk-small">One-time payment, plus VAT where it applies</span>}
            </div>
            <div className="mk-buybox-actions">
              <BuyNow slug={p.slug} free={p.is_free} className="mk-btn mk-btn-ink mk-btn-lg mk-btn-block" />
              <div className="mk-buybox-row">
                {!p.is_free && <AddToCart slug={p.slug} title={p.title} className="mk-btn mk-btn-line mk-btn-lg" />}
                <OpenDemo href={p.demo_url} className="mk-btn mk-btn-line mk-btn-lg" label="Live demo" />
              </div>
            </div>
            <dl className="mk-facts">
              <div><dt>Category</dt><dd>{cat?.name}</dd></div>
              <div><dt>Type</dt><dd>{KIND[p.kind]}</dd></div>
              <div><dt>Formats</dt><dd className="mk-formats" aria-label={formatList(p.formats)}>
                {p.formats.includes("zip") && <span><Download aria-hidden="true" /> ZIP</span>}
                {p.formats.includes("figma") && <span><FigmaIcon /> Figma</span>}
                <span><ClaudeIcon /> Claude</span>
              </dd></div>
              <div><dt>Version</dt><dd>{p.version}</dd></div>
              <div><dt>Last updated</dt><dd>{shortDate(p.updated_at)}</dd></div>
              <div><dt>License</dt><dd><Link className="mk-link" href="/license">Standard</Link></dd></div>
            </dl>
            <ul className="mk-trust">
              <li><Download aria-hidden="true" />Download right after payment, and again any time from your account.</li>
              <li><RefreshCw aria-hidden="true" />Future updates to this version are free and appear in your downloads.</li>
              <li><ShieldCheck aria-hidden="true" />Secure checkout by Polar. Your PDF invoice is in your account.</li>
              <li><ClaudeIcon />Works with Claude: connect your own Claude and let it adapt this design to your brand and data. <Link className="mk-link" href="/claude">How it works</Link></li>
            </ul>
          </aside>
        </div>

        <div className="mk-details" style={{ paddingBottom: "clamp(48px, 6vw, 88px)" }}>
          <div className="mk-prose">
            <section>
              <h2>About this {p.kind === "mobile" ? "design" : "template"}</h2>
              <p>{p.description}</p>
            </section>
            {p.includes.length > 0 && (
              <section>
                <h2>What&apos;s included</h2>
                <ul className="mk-checks">
                  {p.includes.map((x) => <li key={x}><Check aria-hidden="true" />{x}</li>)}
                </ul>
              </section>
            )}
            {hasFigma && (
              <section>
                <h2><FigmaIcon style={{ width: 22, height: 22, verticalAlign: "-3px" }} /> Figma file</h2>
                <p>After purchase, open My Account, then Figma Resources, and duplicate the file into your own Figma workspace.</p>
              </section>
            )}
          </div>
          <div className="mk-side-cards">
            {p.compatibility.length > 0 && (
              <div className="mk-side-card"><h3>Compatibility</h3><ul>{p.compatibility.map((x) => <li key={x}>{x}</li>)}</ul></div>
            )}
            {p.requirements.length > 0 && (
              <div className="mk-side-card"><h3>Requirements</h3><ul>{p.requirements.map((x) => <li key={x}>{x}</li>)}</ul></div>
            )}
            <div className="mk-side-card">
              <h3>License</h3>
              <ul>
                <li>Use in unlimited personal and commercial projects of your own</li>
                <li>Use in one client project per purchase</li>
                <li>No reselling or redistributing the files</li>
              </ul>
              <Link className="mk-link" href="/license">Read the full license</Link>
            </div>
            <div className="mk-side-card">
              <h3>Updates</h3>
              <ul>
                <li>Version {p.version}, updated {shortDate(p.updated_at)}</li>
                <li>{p.changelog ?? "Every update is added to your downloads at no cost."}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mk-sec mk-sec-soft" aria-labelledby="related-title">
          <div className="mk-wrap">
            <div className="mk-sec-head">
              <div><h2 className="mk-h2" id="related-title">Related products</h2></div>
            </div>
            <div className="mk-grid">
              {related.map((r) => <ProductCard key={r.id} product={r} categoryName={categories.find((c) => c.slug === r.category_slug)?.name ?? ""} />)}
            </div>
          </div>
        </section>
      )}

      <div className="mk-mobile-bar">
        <span className={p.is_free ? "mk-price is-free" : "mk-price"}>{money(p.price_cents, p.currency)}</span>
        <OpenDemo href={p.demo_url} className="mk-btn mk-btn-line" label="Demo" />
        <BuyNow slug={p.slug} free={p.is_free} className="mk-btn mk-btn-lime" />
      </div>
    </>
  );
}
