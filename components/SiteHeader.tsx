"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

/**
 * The site navigation. Over the workbench photo (`over`) it starts transparent with white text and turns solid once
 * the photo has scrolled away; on other pages it is solid from the start.
 */
export function SiteHeader({ over = false }: { over?: boolean }) {
  const [solid, setSolid] = useState(!over);

  useEffect(() => {
    if (!over) return;
    const onScroll = () => setSolid(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [over]);

  return (
    <header className={`site-nav${over ? " is-over" : ""}${solid ? " is-solid" : ""}`}>
      <div className="wrap site-nav-in">
        <Link className="site-mark" href="/" aria-label="uniDev home">
          <Image src="/unidev-logo.png" alt="uniDev" width={640} height={189} priority className="logo-ink" />
          <Image src="/unidev-logo-light.png" alt="" width={640} height={189} priority className="logo-light" aria-hidden="true" />
        </Link>
        <nav aria-label="Primary">
          <Link href="/#apps">Apps</Link>
          <Link href="/#templates">Templates</Link>
          <Link href="/pricing">Pricing</Link>
        </nav>
      </div>
    </header>
  );
}
