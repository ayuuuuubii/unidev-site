import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { searchFonts } from "@/lib/library/data";
import { FontBrowser } from "@/components/library/assets";
import { LibHead, LibNav } from "@/components/library/Head";

export const metadata: Metadata = { title: "Fonts · Library", description: "Open-source font families from Fontsource with live previews, weights and install code." };
type P = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const PER = 24;

export default function FontsPage(props: P) {
  return (
    <>
      <LibHead loop="fonts" crumbs={[{ href: "/library", label: "Library" }, { label: "Fonts" }]} title="Fonts" lead="Open-source font families. Type your own preview text, then copy the install, import or CSS.">
        <LibNav active="fonts" />
      </LibHead>
      <div className="mk-wrap">
        <Suspense fallback={<div className="lib-skel lib-skel-card" aria-busy="true" />}><Body {...props} /></Suspense>
      </div>
    </>
  );
}

async function Body({ searchParams }: P) {
  const sp = await searchParams;
  const one = (v: unknown) => (typeof v === "string" ? v.slice(0, 60) : undefined);
  const q = one(sp.q), category = one(sp.category);
  const page = Math.max(1, Math.min(200, Number(one(sp.page)) || 1));
  const res = await searchFonts({ q, category, limit: PER, offset: (page - 1) * PER });
  const pages = Math.ceil(res.total / PER);
  const link = (p: number) => { const u = new URLSearchParams(); if (q) u.set("q", q); if (category) u.set("category", category); if (p > 1) u.set("page", String(p)); const s = u.toString(); return s ? `/library/fonts?${s}` : "/library/fonts"; };
  return (
    <>
      <form className="lib-filters" action="/library/fonts" method="get" role="search">
        <label className="lib-search"><span className="mk-sr">Search fonts</span><input type="search" name="q" defaultValue={q} placeholder="Inter, Roboto, Playfair…" maxLength={60} /></label>
        <label><span>Category</span>
          <select name="category" defaultValue={category ?? ""}>
            <option value="">All</option>
            {Object.entries(res.categories).sort((a, b) => b[1] - a[1]).map(([c, n]) => <option key={c} value={c}>{c} ({n})</option>)}
          </select>
        </label>
        <button className="mk-btn mk-btn-ink mk-btn-sm" type="submit">Search</button>
      </form>
      <p className="lib-bar" aria-live="polite"><span><b>{res.total.toLocaleString("en")}</b> families</span></p>
      {res.items.length ? <FontBrowser fonts={res.items} /> : <div className="mk-empty"><SearchX aria-hidden="true" /><h3>No font matches</h3></div>}
      {pages > 1 && (
        <nav className="lib-pager" aria-label="Pages">
          {page > 1 ? <Link href={link(page - 1)} rel="prev"><ChevronLeft aria-hidden="true" /> Previous</Link> : <span />}
          <span>Page {page} of {pages}</span>
          {page < pages ? <Link href={link(page + 1)} rel="next">Next <ChevronRight aria-hidden="true" /></Link> : <span />}
        </nav>
      )}
      <p className="lib-muted lib-small">Font data and files from <a className="mk-link" href="https://fontsource.org" target="_blank" rel="noopener noreferrer">Fontsource</a>. Each family keeps its own license (most are SIL Open Font License).</p>
    </>
  );
}
