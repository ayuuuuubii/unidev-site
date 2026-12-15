import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { searchColors } from "@/lib/library/data";
import { ColorBrowser } from "@/components/library/assets";
import { LibHead, LibNav } from "@/components/library/Head";

export const metadata: Metadata = { title: "Colors · Library", description: "Search over 30,000 named colors by name or hex, copy HEX, RGB or HSL and check contrast." };
type P = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const PER = 96;

export default function ColorsPage(props: P) {
  return (
    <>
      <LibHead loop="colors" crumbs={[{ href: "/library", label: "Library" }, { label: "Colors" }]} title="Colors" lead="Search named colors by name or hex. Copy HEX, RGB or HSL and check contrast against any background.">
        <LibNav active="colors" />
      </LibHead>
      <div className="mk-wrap">
        <Suspense fallback={<div className="lib-skel lib-skel-card" aria-busy="true" />}><Body {...props} /></Suspense>
      </div>
    </>
  );
}

async function Body({ searchParams }: P) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : undefined;
  const page = Math.max(1, Math.min(400, Number(typeof sp.page === "string" ? sp.page : 1) || 1));
  const res = await searchColors({ q, limit: PER, offset: (page - 1) * PER });
  const pages = Math.ceil(res.total / PER);
  const link = (p: number) => { const u = new URLSearchParams(); if (q) u.set("q", q); if (p > 1) u.set("page", String(p)); const s = u.toString(); return s ? `/library/colors?${s}` : "/library/colors"; };
  return (
    <>
      <form className="lib-filters" action="/library/colors" method="get" role="search">
        <label className="lib-search"><span className="mk-sr">Search colors</span><input type="search" name="q" defaultValue={q} placeholder="ocean, #ff7a00…" maxLength={60} /></label>
        <button className="mk-btn mk-btn-ink mk-btn-sm" type="submit">Search</button>
      </form>
      <p className="lib-bar" aria-live="polite"><span><b>{res.total.toLocaleString("en")}</b> colors</span></p>
      {res.items.length ? <ColorBrowser key={`${q}-${page}`} colors={res.items} /> : <div className="mk-empty"><SearchX aria-hidden="true" /><h3>No color matches</h3></div>}
      {pages > 1 && (
        <nav className="lib-pager" aria-label="Pages">
          {page > 1 ? <Link href={link(page - 1)} rel="prev"><ChevronLeft aria-hidden="true" /> Previous</Link> : <span />}
          <span>Page {page} of {pages}</span>
          {page < pages ? <Link href={link(page + 1)} rel="next">Next <ChevronRight aria-hidden="true" /></Link> : <span />}
        </nav>
      )}
      <p className="lib-muted lib-small">Color names from <a className="mk-link" href="https://github.com/meodai/color-names" target="_blank" rel="noopener noreferrer">color-names by meodai</a> (MIT).</p>
    </>
  );
}
