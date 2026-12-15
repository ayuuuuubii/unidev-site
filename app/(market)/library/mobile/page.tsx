import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LibHead, LibNav } from "@/components/library/Head";
import { MobileCard } from "@/components/library/MobileCard";
import { getMobileItems, LANGUAGES, SECTIONS, showDrafts, toCard } from "@/lib/library/mobile";

export const metadata: Metadata = {
  title: "Mobile motion & UI library",
  description: "Transitions, motion, UI and UX for iOS and Android apps, sorted by language, with looping previews and live demos.",
};
type P = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function MobileLibrary(props: P) {
  return (
    <>
      <LibHead loop="mobile"
        crumbs={[{ href: "/library", label: "Library" }, { label: "Mobile" }]}
        title="Mobile motion & UI"
        lead={<>Transitions, motion, UI and UX for iOS and Android apps, sorted by the language they are built in. Every effect has a looping preview and a live demo you can play with. Like one? Ask for it in the Studio chat and it goes into your app.</>}
      >
        <div className="lib-hero-ctas">
          <Link className="mk-btn mk-btn-ink" href="/#prompt">Use it in my app <ArrowRight aria-hidden="true" className="lib-i" /></Link>
          <Link className="mk-btn mk-btn-line" href="/designs">See our app designs</Link>
        </div>
        <LibNav active="mobile" />
      </LibHead>
      <div className="mk-wrap">
        <Suspense fallback={<div className="lib-mgrid" aria-busy="true">{Array.from({ length: 6 }, (_, i) => <div key={i} className="lib-mcard is-ghost" />)}</div>}>
          <Body {...props} />
        </Suspense>
      </div>
    </>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function Body({ searchParams }: P) {
  const [sp, all] = await Promise.all([searchParams, getMobileItems(showDrafts())]);
  const section = SECTIONS.some((s) => s.id === one(sp.section)) ? one(sp.section) : "";
  const language = LANGUAGES.some((l) => l.id === one(sp.language)) ? one(sp.language) : "";
  const href = (next: { section?: string; language?: string }) => {
    const q = new URLSearchParams();
    const s = next.section ?? section, l = next.language ?? language;
    if (s) q.set("section", s);
    if (l) q.set("language", l);
    const qs = q.toString();
    return qs ? `/library/mobile?${qs}` : "/library/mobile";
  };
  const inLang = language ? all.filter((i) => i.language === language) : all;
  const inSection = section ? all.filter((i) => i.section === section) : all;
  const items = inLang.filter((i) => !section || i.section === section);

  return (
    <div className="lib-browse">
      <div className="lib-mfilters">
        <nav className="lib-subs" aria-label="Section">
          <Link href={href({ section: "" })} aria-current={!section ? "page" : undefined}>All <small>{inLang.length}</small></Link>
          {SECTIONS.map((s) => (
            <Link key={s.id} href={href({ section: s.id })} aria-current={section === s.id ? "page" : undefined}>
              {s.label} <small>{inLang.filter((i) => i.section === s.id).length}</small>
            </Link>
          ))}
        </nav>
        <nav className="lib-subs" aria-label="Language">
          <Link href={href({ language: "" })} aria-current={!language ? "page" : undefined}>Every language</Link>
          {LANGUAGES.map((l) => {
            const n = inSection.filter((i) => i.language === l.id).length;
            return n > 0 || language === l.id ? (
              <Link key={l.id} href={href({ language: l.id })} aria-current={language === l.id ? "page" : undefined}>{l.label} <small>{n}</small></Link>
            ) : (
              <span key={l.id} className="lib-soon" title="Coming soon">{l.label} <small>soon</small></span>
            );
          })}
        </nav>
      </div>
      {items.length === 0 ? (
        <p className="lib-muted">Nothing here yet. New effects are added every week.</p>
      ) : (
        <div className="lib-mgrid">{items.map((i) => <MobileCard key={i.slug} item={toCard(i)} />)}</div>
      )}
    </div>
  );
}
