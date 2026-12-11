import Link from "next/link";
import { ChevronRight } from "lucide-react";

/** Page header with breadcrumbs, shared by every library page. */
export function LibHead({ crumbs, title, lead, children }: { crumbs: { href?: string; label: string }[]; title: string; lead?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mk-page-head">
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
