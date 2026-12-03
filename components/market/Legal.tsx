import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { LEGAL } from "@/lib/legal";

export function Legal({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return (
    <>
      <header className="mk-page-head">
        <div className="mk-wrap">
          <nav className="mk-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight aria-hidden="true" /><span>{title}</span></nav>
          <h1 className="mk-h1" style={{ fontSize: "clamp(36px, 4.4vw, 60px)" }}>{title}</h1>
          <p className="mk-lead" style={{ maxWidth: "62ch" }}>{lead}</p>
          <small style={{ color: "var(--mk-ink-3)" }}>Last updated {LEGAL.updated}</small>
        </div>
      </header>
      <div className="mk-wrap">
        <article className="mk-legal">{children}</article>
      </div>
    </>
  );
}
