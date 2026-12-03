import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Code2, Download, LayoutDashboard, LayoutTemplate, Lock, ShoppingBag, Smartphone, Sparkles } from "lucide-react";
import { getCategories, getProducts, type Product } from "@/lib/market";
import { CATEGORY_TONE } from "@/lib/tones";
import { FigmaIcon } from "@/components/market/FigmaIcon";
import { ProductCard } from "@/components/market/ProductCard";
import { MobileShowcase } from "@/components/market/MobileShowcase";
import { StageBand } from "@/components/market/StageBand";

const CAT_ICON = { "e-commerce": ShoppingBag, "landing-pages": LayoutTemplate, dashboards: LayoutDashboard, "mobile-ui": Smartphone } as const;

function Ribbon({ products }: { products: Product[] }) {
  const mobile = products.filter((p) => p.kind === "mobile");
  const web = products.filter((p) => p.kind !== "mobile");
  // Phones and site previews alternate along a shallow arch.
  const items: { p: Product; src: string; phone: boolean }[] = [];
  const max = Math.max(mobile.length, web.length);
  for (let n = 0; n < max && items.length < 9; n++) {
    if (mobile[n]) items.push({ p: mobile[n], src: mobile[n].cover, phone: true });
    if (web[n] && items.length < 9) items.push({ p: web[n], src: web[n].cover, phone: false });
  }
  const mid = (items.length - 1) / 2;
  return (
    <div className="mk-ribbon" aria-label="A few of the designs">
      {items.map(({ p, src, phone }, n) => {
        const d = n - mid;
        return (
          <Link
            key={p.id + src}
            href={`/product/${p.slug}`}
            className={`mk-ribbon-item ${phone ? "mk-ribbon-phone" : "mk-ribbon-web"}`}
            style={{ ["--y" as string]: `${Math.round(d * d * 7)}px`, ["--r" as string]: `${(d * 2.2).toFixed(1)}deg`, ["--i" as string]: n }}
            aria-label={p.title}
          >
            <Image src={src} alt="" width={phone ? 390 : 1440} height={phone ? 844 : 900} sizes={phone ? "176px" : "330px"} priority={n < 5} />
          </Link>
        );
      })}
    </div>
  );
}

export default async function Home() {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  const catName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? "";
  const paid = products.filter((p) => !p.is_free);
  const free = products.filter((p) => p.is_free);
  const mobile = products.filter((p) => p.kind === "mobile");
  const featured = [...paid.filter((p) => p.featured), ...paid.filter((p) => !p.featured)].slice(0, 8);
  const latest = [...paid].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.sort - a.sort).slice(0, 4);

  return (
    <>
      <section className="mk-hero">
        <div className="mk-wrap">
          <div className="mk-hero-copy mk-enter">
            <span className="mk-hero-badge"><b>New</b>Kora, Stride and Vela app designs are live</span>
            <h1 className="mk-h1">Design better.<br />Build faster.</h1>
            <p className="mk-lead">Discover premium website templates, UI kits and digital experiences designed for creators, developers and businesses.</p>
            <div className="mk-hero-cta">
              <Link className="mk-btn mk-btn-ink mk-btn-lg" href="/templates">Explore Templates</Link>
              <Link className="mk-btn mk-btn-line mk-btn-lg" href="/freebies">Explore Freebies</Link>
            </div>
            <div className="mk-hero-stats">
              <span><BadgeCheck aria-hidden="true" />{products.length} products</span>
              <span><BadgeCheck aria-hidden="true" />Pay once, no subscription</span>
              <span><BadgeCheck aria-hidden="true" />Download again any time</span>
            </div>
          </div>
          <Ribbon products={products} />
          <MobileShowcase products={mobile} />
        </div>
      </section>

      <section className="mk-sec" aria-labelledby="cats-title">
        <div className="mk-wrap">
          <div className="mk-sec-head">
            <div>
              <h2 className="mk-h2" id="cats-title">Browse by category</h2>
              <p>Four kinds of product, each one finished and ready to download.</p>
            </div>
            <Link className="mk-btn mk-btn-line" href="/templates">All templates <ArrowRight aria-hidden="true" /></Link>
          </div>
          <div className="mk-cats">
            {categories.map((c) => {
              const inCat = products.filter((p) => p.category_slug === c.slug);
              const Icon = CAT_ICON[c.slug as keyof typeof CAT_ICON] ?? Sparkles;
              return (
                <Link key={c.slug} href={`/category/${c.slug}`} className="mk-cat">
                  <div className="mk-cat-art" style={{ ["--tone" as string]: CATEGORY_TONE[c.slug] }}>
                    {inCat.length === 0 ? (
                      <span className="is-soon"><Icon aria-hidden="true" />&nbsp;New designs on the way</span>
                    ) : c.slug === "mobile-ui" ? (
                      inCat.slice(0, 3).map((p) => <Image key={p.id} className="is-phone" src={p.cover} alt="" width={390} height={844} sizes="90px" />)
                    ) : (
                      inCat.slice(0, 2).map((p) => <Image key={p.id} className="is-web" src={p.cover} alt="" width={1440} height={900} sizes="260px" />)
                    )}
                  </div>
                  <div className="mk-cat-text">
                    <h3>{c.name} <ArrowRight aria-hidden="true" /></h3>
                    <p>{inCat.length > 0 ? `${inCat.length} ${inCat.length === 1 ? "product" : "products"}. ` : ""}{c.summary}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mk-sec mk-sec-soft" aria-labelledby="featured-title">
        <div className="mk-wrap">
          <div className="mk-sec-head">
            <div>
              <h2 className="mk-h2" id="featured-title">Featured products</h2>
              <p>Open any demo in your browser before you buy. What you see is what you download.</p>
            </div>
            <Link className="mk-btn mk-btn-line" href="/templates">See all <ArrowRight aria-hidden="true" /></Link>
          </div>
          <div className="mk-grid">
            {featured.map((p, n) => <ProductCard key={p.id} product={p} categoryName={catName(p.category_slug)} priority={n < 4} />)}
          </div>
        </div>
      </section>

      {mobile.length > 0 && (
        <section className="mk-sec mk-stage-band" aria-label="Mobile app designs">
          <div className="mk-wrap">
            <StageBand products={mobile} />
          </div>
        </section>
      )}

      <section className="mk-sec" aria-labelledby="latest-title">
        <div className="mk-wrap">
          <div className="mk-sec-head">
            <div>
              <h2 className="mk-h2" id="latest-title">Latest templates</h2>
              <p>The newest additions to the collection.</p>
            </div>
          </div>
          <div className="mk-grid">
            {latest.map((p) => <ProductCard key={p.id} product={p} categoryName={catName(p.category_slug)} />)}
          </div>
        </div>
      </section>

      {free.length > 0 && (
        <section className="mk-sec mk-sec-soft" aria-labelledby="free-title">
          <div className="mk-wrap mk-free-band">
            <div className="mk-sec-head">
              <div>
                <span className="mk-chip mk-chip-free" style={{ justifySelf: "start" }}>Free</span>
                <h2 className="mk-h2" id="free-title">Free templates</h2>
                <p>Free to download and use, with the same files and licence as everything else. Sign in, and they stay in your account.</p>
                <Link className="mk-btn mk-btn-ink" href="/freebies" style={{ justifySelf: "start" }}>All freebies</Link>
              </div>
            </div>
            <div className="mk-grid mk-grid-3">
              {free.slice(0, 3).map((p) => <ProductCard key={p.id} product={p} categoryName={catName(p.category_slug)} />)}
            </div>
          </div>
        </section>
      )}

      <section className="mk-sec" aria-labelledby="why-title">
        <div className="mk-wrap">
          <div className="mk-sec-head">
            <div>
              <h2 className="mk-h2" id="why-title">Why unidev.online</h2>
              <p>Everything is made to be opened, read and shipped by a real person.</p>
            </div>
          </div>
          <ul className="mk-why">
            <li><span className="mk-why-ic"><Sparkles aria-hidden="true" /></span><h3>Premium quality</h3><p>Every screen and section is designed and coded by hand, with real content instead of filler.</p></li>
            <li><span className="mk-why-ic"><Download aria-hidden="true" /></span><h3>Instant downloads</h3><p>Your ZIP is ready the moment payment clears, and it stays in your account to download again.</p></li>
            <li><span className="mk-why-ic"><FigmaIcon /></span><h3>Figma ready</h3><p>Products marked Figma include a file you duplicate into your own workspace.</p></li>
            <li><span className="mk-why-ic"><Code2 aria-hidden="true" /></span><h3>Developer friendly</h3><p>Plain HTML, CSS and JavaScript with clear structure. No lock-in, no build step required.</p></li>
            <li><span className="mk-why-ic"><Lock aria-hidden="true" /></span><h3>Secure purchases</h3><p>Checkout by Polar with VAT handled for you. One-time payments, never a subscription.</p></li>
          </ul>
        </div>
      </section>
    </>
  );
}
