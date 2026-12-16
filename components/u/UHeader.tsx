"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { AuthSwitch } from "../home/AuthSwitch";
import { UMenu } from "./UMenu";
import { AgentIcon } from "../market/AgentIcons";

const LINKS: { href: string; label: string; logos?: boolean }[] = [
  { href: "/designs", label: "App designs" },
  { href: "/library", label: "Library" },
  { href: "/claude", label: "MCP", logos: true },
  { href: "/pro", label: "Pro" },
];

/** Claude, ChatGPT (OpenAI) and Cursor logos next to the MCP link: the agents the connector works with. */
function NavLogos() {
  return (
    <span className="u-nav-logos" aria-hidden="true">
      {(["claude", "codex", "cursor"] as const).map((id) => <span key={id}><AgentIcon id={id} /></span>)}
    </span>
  );
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The site header (SiteNavbar, designed with Gemini). Clear at the top of the page, sheer frosted glass once you
 * scroll. The links sit on a glass rail with a white pill that glides behind the one under the cursor. The call to
 * action leans toward the cursor, glows amber where the cursor is, sweeps a sheen and slides a second arrow in.
 * Only the LOOP logo on the left, no wordmark.
 */
export function UHeader({ start = "#prompt" }: { start?: string }) {
  const nav = useRef<HTMLElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const enterLink = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (!pill.current || !nav.current || calm()) return;
    const nr = nav.current.getBoundingClientRect();
    const lr = e.currentTarget.getBoundingClientRect();
    const first = gsap.getProperty(pill.current, "autoAlpha") === 0;
    // Coming in from outside, the pill appears under the link; between links it glides.
    if (first) gsap.set(pill.current, { x: lr.left - nr.left, width: lr.width });
    gsap.to(pill.current, { x: lr.left - nr.left, width: lr.width, autoAlpha: 1, duration: 0.38, ease: "expo.out", overwrite: "auto" });
  };
  const leaveNav = () => {
    if (pill.current) gsap.to(pill.current, { autoAlpha: 0, duration: 0.25, ease: "power2.out" });
  };

  return (
    <header className={`u-head u-nav sticky top-0 z-30 ${scrolled ? "is-scrolled" : ""}`}>
      <div className="u-wrap flex h-16 items-center justify-between gap-4 lg:h-[72px]">
        <Link href="/" aria-label="uniDev home" className="u-nav-logo">
          {/* eslint-disable-next-line @next/next/no-img-element -- small static mark, no optimisation needed */}
          <img src="/u/logo-loop.png" alt="" width={40} height={40} />
        </Link>

        <nav ref={nav} aria-label="Main" onPointerLeave={leaveNav} className="u-nav-rail hidden md:flex">
          <span ref={pill} aria-hidden="true" className="u-nav-pill" />
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onPointerEnter={enterLink} className="u-nav-link">{l.label}{l.logos && <NavLogos />}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-4 sm:gap-5">
          <AuthSwitch
            signedOut={
              <>
                <Link href="/login" className="u-nav-quiet hidden sm:block">Sign in</Link>
                <MagnetCta href={start}>Get started</MagnetCta>
              </>
            }
            signedIn={
              <>
                <Link href="/account" className="u-nav-quiet hidden sm:block">My account</Link>
                <MagnetCta href="/studio/new">Open Studio</MagnetCta>
              </>
            }
          />
          <UMenu links={LINKS} />
        </div>
      </div>
    </header>
  );
}

/** The header's call to action: a magnetic ink pill with an amber spotlight, a sheen and a two-arrow slide. */
export function MagnetCta({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  const btn = useRef<HTMLAnchorElement>(null);
  const glow = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const b = btn.current, g = glow.current;
    return () => { gsap.killTweensOf([b, g]); };
  }, []);
  const move = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse" || calm() || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    // The transform moves the box, so measure from where it would sit at rest.
    const tx = Number(gsap.getProperty(btn.current, "x")) || 0;
    const ty = Number(gsap.getProperty(btn.current, "y")) || 0;
    const relX = e.clientX - (r.left - tx);
    const relY = e.clientY - (r.top - ty);
    gsap.to(btn.current, { x: (relX - r.width / 2) * 0.2, y: (relY - r.height / 2) * 0.26, duration: 0.32, ease: "power3.out", overwrite: "auto" });
    if (glow.current) gsap.to(glow.current, { x: relX, y: relY, opacity: 1, duration: 0.22, ease: "power2.out", overwrite: "auto" });
  };
  const leave = () => {
    if (!btn.current) return;
    gsap.to(btn.current, { x: 0, y: 0, duration: 0.55, ease: "elastic.out(1, 0.48)" });
    if (glow.current) gsap.to(glow.current, { opacity: 0, duration: 0.3, ease: "power2.out" });
  };

  return (
    <Link ref={btn} href={href} onPointerMove={move} onPointerLeave={leave} className={`u-nav-cta group ${className}`}>
      <span ref={glow} aria-hidden="true" className="u-nav-glow" />
      <span aria-hidden="true" className="u-nav-sheen" />
      <span className="relative z-10">{children}</span>
      <span aria-hidden="true" className="u-nav-arrows">
        <svg className="u-nav-arrow-out" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
        <svg className="u-nav-arrow-in" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
      </span>
    </Link>
  );
}
