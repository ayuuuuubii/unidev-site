import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Palette, Shapes, Type } from "lucide-react";
import { getOverview } from "@/lib/library/data";
import { LibHead, LibNav } from "@/components/library/Head";
import { MobileBrowse } from "@/components/library/MobileBrowse";
import { getMobileItems, LANGUAGES, SECTIONS, showDrafts, toCard } from "@/lib/library/mobile";

export const metadata: Metadata = {
  title: "Mobile motion & UI library",
  description: "Transitions, motion, UI and UX for iPhone and Android apps, with looping previews, live demos and open-source code. Plus icons, fonts and colors.",
};

/** The library is mobile-only: four chapters of mobile patterns, then the icons, fonts and colors. */
export default async function LibraryHome() {
  const [o, mobile] = await Promise.all([getOverview(), getMobileItems(showDrafts())]);
  const n = (v: number) => v.toLocaleString("en");
  return (
    <>
      <LibHead
        loop="mobile"
        crumbs={[{ label: "Library" }]}
        title={<>Motion &amp; UI for <span className="lib-hl">mobile apps</span></>}
        lead={<>Transitions, motion, UI and UX for iPhone and Android. Every item has a looping preview, a live demo you can play with, and open-source code. Like one? Send it to the Studio and it goes into your app.</>}
      >
        <div className="lib-hero-ctas">
          <Link className="mk-btn mk-btn-ink" href="/studio/new">Open the Studio <ArrowRight aria-hidden="true" className="lib-i" /></Link>
          <Link className="mk-btn mk-btn-line" href="/designs">See our app designs</Link>
        </div>
        <LibNav active="mobile" />
      </LibHead>

      <MobileBrowse items={mobile.map(toCard)} chapters={SECTIONS} languages={LANGUAGES} />

      <section className="mk-wrap lib-section lib-assets" aria-labelledby="lib-assets">
        <div className="lib-ch-head">
          <span className="lib-ch-num" aria-hidden="true">+</span>
          <div>
            <h2 id="lib-assets" className="lib-ch-title">Icons, fonts &amp; colors</h2>
            <p className="lib-ch-line">The building blocks every screen needs, free to use in your app.</p>
          </div>
        </div>
        <div className="lib-cats">
          <Link href="/library/icons" className="lib-cat is-asset"><Shapes aria-hidden="true" /><b>Icons</b><span>{n(o.totals.icons)} in {n(o.totals.icon_sets)} sets</span></Link>
          <Link href="/library/fonts" className="lib-cat is-asset"><Type aria-hidden="true" /><b>Fonts</b><span>{n(o.totals.fonts)} families</span></Link>
          <Link href="/library/colors" className="lib-cat is-asset"><Palette aria-hidden="true" /><b>Colors</b><span>{n(o.totals.colors)} names</span></Link>
        </div>
        <p className="lib-muted lib-assets-note">Everything comes from open-source projects. <Link className="mk-link" href="/library/licenses">Licenses and attribution</Link></p>
      </section>
    </>
  );
}
