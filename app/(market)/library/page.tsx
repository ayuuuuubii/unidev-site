import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Palette, Shapes, Type } from "lucide-react";
import { getOverview, searchResources, subcategoriesOf, topCategories } from "@/lib/library/data";
import { LibGrid } from "@/components/library/LibCard";
import { LibHead, LibNav } from "@/components/library/Head";
import { MobileCard } from "@/components/library/MobileCard";
import { getMobileItems, showDrafts, toCard } from "@/lib/library/mobile";

export const metadata: Metadata = {
  title: "Design & dev library",
  description: "Open-source UI components, blocks, icons, fonts and colors for web and mobile, with live previews, code and licenses.",
};

export default async function LibraryHome() {
  const [o, recent, popular, buttons, mobile] = await Promise.all([getOverview(), searchResources({ sort: "recent", limit: 8 }), searchResources({ sort: "popular", limit: 8, type: "block" }), searchResources({ sub: "buttons", sort: "popular", limit: 8 }), getMobileItems(showDrafts())]);
  const effects = mobile.filter((i) => i.kind === "effect").slice(0, 4);
  const n = (v: number) => v.toLocaleString("en");
  const cats = topCategories(o);
  return (
    <>
      <LibHead loop="home"
        crumbs={[{ label: "Library" }]}
        title="Take inspiration, or pick a style"
        lead={<>Browse {n(o.totals.resources)} open-source components and blocks, {n(o.totals.icons)} icons, {n(o.totals.fonts)} fonts and {n(o.totals.colors)} colors. Found a style you like? Ask for it in the Studio chat and it goes into your app design. Or let our AI agent pick what fits your app&rsquo;s style.</>}
      >
        <div className="lib-hero-ctas">
          <Link className="mk-btn mk-btn-ink" href="/#prompt">Let the AI pick for my app <ArrowRight aria-hidden="true" className="lib-i" /></Link>
          <Link className="mk-btn mk-btn-line" href="/designs">See our app designs</Link>
        </div>
        <form className="lib-hero-search" action="/library/search" method="get" role="search">
          <label className="mk-sr" htmlFor="lib-q">Search the library</label>
          <input id="lib-q" type="search" name="q" placeholder="Try “loader”, “pricing”, “toggle”…" maxLength={100} />
          <button className="mk-btn mk-btn-ink" type="submit">Search</button>
        </form>
        <LibNav active="components" />
      </LibHead>

      {effects.length > 0 && (
        <section className="mk-wrap lib-section" aria-labelledby="lib-mobile">
          <div className="lib-section-head">
            <h2 id="lib-mobile" className="mk-h3">New: mobile motion &amp; UI <span className="lib-new">New</span></h2>
            <Link className="mk-link" href="/library/mobile">See all <ArrowRight aria-hidden="true" className="lib-i" /></Link>
          </div>
          <div className="lib-mgrid">{effects.map((i) => <MobileCard key={i.slug} item={toCard(i)} />)}</div>
        </section>
      )}

      <section className="mk-wrap lib-section" aria-labelledby="lib-cats">
        <h2 id="lib-cats" className="mk-h3">Browse by category</h2>
        <div className="lib-cats">
          {cats.map((c) => (
            <Link key={c.slug} href={`/library/${c.slug}`} className="lib-cat">
              <b>{c.name}</b>
              <span>{n(c.count)} items</span>
              <small>{subcategoriesOf(o, c.slug).slice(0, 4).map((s) => s.name).join(" · ")}</small>
            </Link>
          ))}
          <Link href="/library/icons" className="lib-cat is-asset"><Shapes aria-hidden="true" /><b>Icons</b><span>{n(o.totals.icons)} in {n(o.totals.icon_sets)} sets</span></Link>
          <Link href="/library/fonts" className="lib-cat is-asset"><Type aria-hidden="true" /><b>Fonts</b><span>{n(o.totals.fonts)} families</span></Link>
          <Link href="/library/colors" className="lib-cat is-asset"><Palette aria-hidden="true" /><b>Colors</b><span>{n(o.totals.colors)} names</span></Link>
        </div>
      </section>

      <section className="mk-wrap lib-section" aria-labelledby="lib-live">
        <div className="lib-section-head">
          <h2 id="lib-live" className="mk-h3">Buttons, live</h2>
          <Link className="mk-link" href="/library/ui-components/buttons">See all <ArrowRight aria-hidden="true" className="lib-i" /></Link>
        </div>
        <LibGrid items={buttons.items} />
      </section>

      <section className="mk-wrap lib-section" aria-labelledby="lib-recent">
        <div className="lib-section-head">
          <h2 id="lib-recent" className="mk-h3">Recently added</h2>
          <Link className="mk-link" href="/library/search?sort=recent">See all <ArrowRight aria-hidden="true" className="lib-i" /></Link>
        </div>
        <LibGrid items={recent.items} />
      </section>

      {popular.items.length > 0 && (
        <section className="mk-wrap lib-section" aria-labelledby="lib-blocks">
          <div className="lib-section-head">
            <h2 id="lib-blocks" className="mk-h3">Blocks</h2>
            <Link className="mk-link" href="/library/search?type=block">See all <ArrowRight aria-hidden="true" className="lib-i" /></Link>
          </div>
          <LibGrid items={popular.items} />
        </section>
      )}

      <section className="mk-wrap lib-section lib-sources" aria-labelledby="lib-src">
        <h2 id="lib-src" className="mk-h3">Sources</h2>
        <p className="lib-muted">Imported from public repositories and APIs, updated automatically. <Link className="mk-link" href="/library/licenses">Licenses and attribution</Link></p>
        <ul>
          {o.sources.map((s) => (
            <li key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a> <span className="lib-muted">{s.license ?? "per item"}</span></li>
          ))}
        </ul>
      </section>
    </>
  );
}
