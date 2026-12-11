"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ClaudeIcon } from "@/components/market/ClaudeIcon";
import { Grid2x2, Library, Menu, Smartphone, User, X } from "lucide-react";

type Cat = { slug: string; name: string; summary: string; count: number };

/** Desktop: logo, Studio, App designs, Library, Pricing, Use with Claude, My Account. Phones: logo, account and a menu sheet. */
// The path is only known at request time, so the static shell renders the header without it and the
// path-aware copy streams in (Cache Components needs usePathname inside Suspense).
export function Header({ categories }: { categories: Cat[] }) {
  return (
    <Suspense fallback={<HeaderView categories={categories} path={null} />}>
      <HeaderWithPath categories={categories} />
    </Suspense>
  );
}

function HeaderWithPath({ categories }: { categories: Cat[] }) {
  return <HeaderView categories={categories} path={usePathname()} />;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- categories stay in the props for the layout; the menu no longer lists them
function HeaderView({ categories, path }: { categories: Cat[]; path: string | null }) {
  const [scrolled, setScrolled] = useState(false);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu on navigation and Escape.
  const [lastPath, setLastPath] = useState(path);
  if (lastPath !== path) {
    setLastPath(path);
    setSheet(false);
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = sheet ? "hidden" : "";
  }, [sheet]);

  const current = (href: string) => (path === href ? "page" : undefined);

  return (
    <header className={`mk-head${scrolled ? " is-scrolled" : ""}`}>
      <div className="mk-wrap mk-head-in">
        <Link className="mk-logo" href="/" aria-label="uniDev Studio home">
          <Image src="/home/logo.png" alt="" width={52} height={52} priority />
          uniDev Studio
        </Link>

        <nav className="mk-nav" aria-label="Primary">
          <Link href="/#prompt">Studio</Link>
          <Link href="/designs">App designs</Link>
          <Link href="/library" aria-current={path?.startsWith("/library") ? "page" : undefined} className="mk-nav-new">Library <span className="mk-new">New</span></Link>
          <Link href="/#pricing">Pricing</Link>
          <Link href="/claude" aria-current={current("/claude")} className="mk-nav-claude"><ClaudeIcon /> Use with Claude</Link>
        </nav>

        <div className="mk-head-actions">
          <Link className="mk-account-btn" href="/account" aria-label="My account">
            <User aria-hidden="true" />
            <span>My Account</span>
          </Link>
          <button type="button" className="mk-icon-btn mk-menu-btn" aria-label="Open menu" aria-expanded={sheet} onClick={() => setSheet(true)}>
            <Menu aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mk-sheet" data-open={sheet} role="dialog" aria-modal="true" aria-label="Menu">
        <div className="mk-sheet-scrim" onClick={() => setSheet(false)} />
        {sheet && (
          <div className="mk-sheet-panel">
            <div className="mk-sheet-top">
              <Link className="mk-logo" href="/">
                <Image src="/home/logo.png" alt="" width={52} height={52} />
                uniDev Studio
              </Link>
              <button type="button" className="mk-icon-btn" aria-label="Close menu" onClick={() => setSheet(false)}>
                <X aria-hidden="true" />
              </button>
            </div>
            <Link href="/#prompt"><Grid2x2 aria-hidden="true" />Studio</Link>
            <Link href="/designs"><Smartphone aria-hidden="true" />App designs</Link>
            <Link href="/library"><Library aria-hidden="true" />Library <span className="mk-new">New</span></Link>
            <Link href="/claude"><ClaudeIcon />Use with Claude</Link>
            <Link href="/account"><User aria-hidden="true" />My Account</Link>
          </div>
        )}
      </div>
    </header>
  );
}
