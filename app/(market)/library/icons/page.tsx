import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { getIconSets, searchIcons } from "@/lib/library/data";
import { IconBrowser } from "@/components/library/assets";
import { LibHead, LibNav } from "@/components/library/Head";

export const metadata: Metadata = { title: "Icons · Library", description: "Search open-source icons from Lucide, Tabler, Phosphor, Material Design, Heroicons, Remix, Bootstrap and Simple Icons. Copy SVG, React or Vue code." };
type P = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const PER = 120;

export default function IconsPage(props: P) {
  return (
    <>
      <LibHead loop="icons" crumbs={[{ href: "/library", label: "Library" }, { label: "Icons" }]} title="Icons" lead="Open-source icon sets. Pick an icon, set its color and size, then copy SVG, React, Vue or HTML.">
        <LibNav active="icons" />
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
  const q = one(sp.q), prefix = one(sp.set);
  const page = Math.max(1, Math.min(160, Number(one(sp.page)) || 1));
  const [sets, res] = await Promise.all([getIconSets(), searchIcons({ q, prefix, limit: PER, offset: (page - 1) * PER })]);
  const full = sets.filter((s) => s.imported > 0);
  const setInfo = Object.fromEntries(sets.map((s) => [s.prefix, { name: s.name, license: s.license_spdx ?? s.license, license_url: s.license_url, author: s.author }]));
  const pages = Math.ceil(Math.min(res.total, 20000) / PER);
  const link = (p: number) => { const u = new URLSearchParams(); if (q) u.set("q", q); if (prefix) u.set("set", prefix); if (p > 1) u.set("page", String(p)); const s = u.toString(); return s ? `/library/icons?${s}` : "/library/icons"; };
  return (
    <>
      <form className="lib-filters" action="/library/icons" method="get" role="search">
        <label className="lib-search"><span className="mk-sr">Search icons</span><input type="search" name="q" defaultValue={q} placeholder="arrow, user, heart…" maxLength={60} /></label>
        <label><span>Set</span>
          <select name="set" defaultValue={prefix ?? ""}>
            <option value="">All sets</option>
            {full.map((s) => <option key={s.prefix} value={s.prefix}>{s.name} ({s.imported.toLocaleString("en")})</option>)}
          </select>
        </label>
        <button className="mk-btn mk-btn-ink mk-btn-sm" type="submit">Search</button>
      </form>
      <p className="lib-bar" aria-live="polite"><span><b>{res.total > 20000 ? "20,000+" : res.total.toLocaleString("en")}</b> icons</span></p>
      {res.items.length ? <IconBrowser key={`${q}-${prefix}-${page}`} icons={res.items} sets={setInfo} /> : (
        <div className="mk-empty"><SearchX aria-hidden="true" /><h3>No icon matches</h3><p>Try a shorter word, like “arrow” or “user”.</p></div>
      )}
      {pages > 1 && (
        <nav className="lib-pager" aria-label="Pages">
          {page > 1 ? <Link href={link(page - 1)} rel="prev"><ChevronLeft aria-hidden="true" /> Previous</Link> : <span />}
          <span>Page {page} of {pages}</span>
          {page < pages ? <Link href={link(page + 1)} rel="next">Next <ChevronRight aria-hidden="true" /></Link> : <span />}
        </nav>
      )}
      <p className="lib-muted lib-small">Icon data from <a className="mk-link" href="https://github.com/iconify/icon-sets" target="_blank" rel="noopener noreferrer">Iconify</a>. Each set keeps its own license, shown when you select an icon. {sets.length} sets are listed; the {full.length} largest open sets are searchable here.</p>
    </>
  );
}
