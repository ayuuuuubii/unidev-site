import Link from "next/link";
import { ChevronRight } from "lucide-react";

/** LOOP, the sloth, on each library section: a pose and one line. Lines come from redesign/chatgpt/pages-copy.md. */
const LOOP = {
  home: ["reading", "Shhh. Library nap."],
  mobile: ["tired", "I tapped once. Time for a break."],
  icons: ["thumbs", "That little moon means bedtime, right?"],
  fonts: ["reading", "I only need one letter. Zzz."],
  colors: ["hang", "My favorite shade is under this tree."],
  collections: ["carry", "I collect naps. Mostly afternoon ones."],
  favorites: ["hang-sleep", "I put a heart on my branch."],
  search: ["lost", "I looked under my branch. Twice."],
  licenses: ["thumbs", "I always credit the tree."],
} as const;
export type LibLoop = keyof typeof LOOP;

/** Page header with breadcrumbs, shared by every library page. */
export function LibHead({ crumbs, title, lead, loop, children }: { crumbs: { href?: string; label: string }[]; title: string; lead?: React.ReactNode; loop?: LibLoop; children?: React.ReactNode }) {
  const pose = loop ? LOOP[loop] : null;
  return (
    <header className="mk-page-head lib-head">
      {pose ? (
        <figure className="lib-loop" aria-hidden="true">
          <p className="lib-loop-line"><b>LOOP</b> {pose[1]}</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- 3 KB pixel sprite, scaled with image-rendering: pixelated */}
          <img src={`/studio/loop/loop-${pose[0]}.webp`} alt="" />
        </figure>
      ) : null}
      <div className="mk-wrap">
        <nav className="mk-crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          {crumbs.map((c) => (
            <span key={c.label} className="lib-crumb"><ChevronRight aria-hidden="true" />{c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</span>
          ))}
        </nav>
        <h1 className="mk-h2">{title}</h1>
        {lead ? <p className="mk-lead">{lead}</p> : null}
        {children}
      </div>
    </header>
  );
}

export function LibNav({ active }: { active: "mobile" | "components" | "icons" | "fonts" | "colors" | "collections" | "favorites" }) {
  const items = [
    ["mobile", "/library/mobile", "Mobile"],
    ["components", "/library", "Components"],
    ["icons", "/library/icons", "Icons"],
    ["fonts", "/library/fonts", "Fonts"],
    ["colors", "/library/colors", "Colors"],
    ["collections", "/library/collections", "Collections"],
    ["favorites", "/library/favorites", "Saved"],
  ] as const;
  return (
    <nav className="lib-nav" aria-label="Library sections">
      {items.map(([id, href, label]) => (
        <Link key={id} href={href} aria-current={id === active ? "page" : undefined}>{label}{id === "mobile" ? <span className="lib-new">New</span> : null}</Link>
      ))}
    </nav>
  );
}
