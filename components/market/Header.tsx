"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ClaudeIcon } from "@/components/market/ClaudeIcon";
import { ChevronDown, Gift, LayoutDashboard, LayoutTemplate, Menu, ShoppingBag, ShoppingCart, Smartphone, User, X, Grid2x2 } from "lucide-react";
import { useMarket } from "@/components/market/Providers";

type Cat = { slug: string; name: string; summary: string; count: number };

const CAT_ICON: Record<string, React.ComponentType<{ "aria-hidden"?: boolean }>> = {
  "e-commerce": ShoppingBag,
  "landing-pages": LayoutTemplate,
  dashboards: LayoutDashboard,
  "mobile-ui": Smartphone,
};

/** Desktop: logo, Templates, Categories, Freebies, My Account, cart. Phones: logo, account, cart and a menu sheet. */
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

function HeaderView({ categories, path }: { categories: Cat[]; path: string | null }) {
  const { cart } = useMarket();
  const [scrolled, setScrolled] = useState(false);
  const [drop, setDrop] = useState(false);
  const [sheet, setSheet] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menus on navigation, outside clicks and Escape.
  const [lastPath, setLastPath] = useState(path);
  if (lastPath !== path) {
    setLastPath(path);
    setDrop(false);
    setSheet(false);
  }
  useEffect(() => {
    const onDown = (e: PointerEvent) => dropRef.current && !dropRef.current.contains(e.target as Node) && setDrop(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (setDrop(false), setSheet(false));
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = sheet ? "hidden" : "";
  }, [sheet]);

  const current = (href: string) => (path === href ? "page" : undefined);
  const count = cart.length;

  return (
    <header className={`mk-head${scrolled ? " is-scrolled" : ""}`}>
      <div className="mk-wrap mk-head-in">
        <Link className="mk-logo" href="/" aria-label="unidev.online home">
          <Image src="/unidev-logo.png" alt="unidev.online" width={640} height={189} priority />
          <span>.online</span>
        </Link>

        <nav className="mk-nav" aria-label="Primary">
          <Link href="/templates" aria-current={current("/templates")}>Templates</Link>
          <div className="mk-drop" ref={dropRef} data-open={drop}>
            <button type="button" aria-expanded={drop} aria-controls="mk-cats-menu" onClick={() => setDrop((d) => !d)}>
              Categories <ChevronDown aria-hidden="true" />
            </button>
            <div className="mk-drop-panel" id="mk-cats-menu">
              {categories.map((c) => {
                const Icon = CAT_ICON[c.slug] ?? Grid2x2;
                return (
                  <Link key={c.slug} href={`/category/${c.slug}`}>
                    <span className="mk-drop-ic"><Icon aria-hidden /></span>
                    <span>
                      <strong>{c.name}</strong>
                      <small>{c.count > 0 ? `${c.count} ${c.count === 1 ? "product" : "products"}` : "Coming soon"}</small>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
          <Link href="/freebies" aria-current={current("/freebies")}>Freebies</Link>
          <Link href="/claude" aria-current={current("/claude")} className="mk-nav-claude"><ClaudeIcon /> Use with Claude</Link>
        </nav>

        <div className="mk-head-actions">
          <Link className="mk-account-btn" href="/account" aria-label="My account">
            <User aria-hidden="true" />
            <span>My Account</span>
          </Link>
          <Link className="mk-icon-btn" href="/cart" aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}>
            <ShoppingCart aria-hidden="true" />
            {count > 0 && <span className="mk-count">{count}</span>}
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
                <Image src="/unidev-logo.png" alt="unidev.online" width={640} height={189} />
              </Link>
              <button type="button" className="mk-icon-btn" aria-label="Close menu" onClick={() => setSheet(false)}>
                <X aria-hidden="true" />
              </button>
            </div>
            <Link href="/templates"><Grid2x2 aria-hidden="true" />All templates</Link>
            <div className="mk-sheet-group">
              <p>Categories</p>
              {categories.map((c) => {
                const Icon = CAT_ICON[c.slug] ?? Grid2x2;
                return (
                  <Link key={c.slug} href={`/category/${c.slug}`}>
                    <Icon aria-hidden />
                    {c.name}
                  </Link>
                );
              })}
            </div>
            <Link href="/freebies"><Gift aria-hidden="true" />Freebies</Link>
            <Link href="/claude"><ClaudeIcon />Use with Claude</Link>
            <Link href="/account"><User aria-hidden="true" />My Account</Link>
            <Link href="/cart"><ShoppingCart aria-hidden="true" />Cart{count > 0 ? ` (${count})` : ""}</Link>
          </div>
        )}
      </div>
    </header>
  );
}
