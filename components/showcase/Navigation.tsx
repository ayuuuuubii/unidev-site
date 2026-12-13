"use client";

import { useRef, useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search, Menu, X } from "lucide-react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { AuthSwitch } from "../home/AuthSwitch";
import { DESIGNS } from "../studio-app/designs";
import { setReference, refById } from "../studio-app/launch";
import { Friend, Phone } from "./Scene";

gsap.registerPlugin(useGSAP);

const resources = [
  ["Components", "/library"], ["Mobile", "/library/mobile"], ["Icons", "/library/icons"],
  ["Fonts", "/library/fonts"], ["Colors", "/library/colors"],
];
const links = [
  ["Designs", "#gallery"], ["Library", "/library"], ["Use with AI", "/claude"],
  ["Pricing", "#pricing"], ["How it works", "#how"],
];
const searchItems = [...DESIGNS.map(d => [d.name + " · " + d.kind, "/apps/" + d.app + "/index.html"]),
  ...resources, ...links, ["New project", "/studio"], ["My projects", "/account/projects"], ["FAQ", "#faq"]];

export function Brand() {
  return <Link href="/" className="ud-brand" aria-label="uniDev home">uniDev</Link>;
}

export function Account() {
  const login = <Link href="/login">Sign in</Link>;
  return process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ? <AuthSwitch signedIn={<Link href="/account">Account</Link>} signedOut={login} /> : login;
}

// Keep each CTA a real link, including before hydration and for modified clicks.
export function Enter({ app, children, className }: { app?: string; children?: ReactNode; className?: string }) {
  const anchor = useRef<HTMLAnchorElement>(null);
  const router = useRouter();
  const pending = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(pending.current), []);
  const { contextSafe } = useGSAP({ scope: anchor });
  const href = app ? "/studio?design=" + app : "/studio";
  return <Link ref={anchor} href={href} className={className ?? "ud-start"} onNavigate={event => contextSafe(() => {
    if (app) setReference(refById(app));
    const curtain = document.getElementById("ud-curtain");
    if (!curtain || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();
    // A throttled animation clock must never block the route change.
    clearTimeout(pending.current);
    pending.current = window.setTimeout(() => router.push(href), 560);
    const rect = anchor.current!.getBoundingClientRect();
    const origin = (rect.left + rect.width / 2) + "px " + (rect.top + rect.height / 2) + "px";
    curtain.dispatchEvent(new Event("loop-launch"));
    gsap.timeline({ defaults: { ease: "power3.inOut" },
      onComplete: () => { curtain.dispatchEvent(new Event("loop-land")); } })
      .fromTo(curtain, { autoAlpha: 1, clipPath: "circle(0px at " + origin + ")" },
        { clipPath: "circle(" + Math.ceil(Math.hypot(innerWidth, innerHeight)) + "px at " + origin + ")", duration: .6, overwrite: true })
      .fromTo(curtain.firstElementChild, { scale: .6, y: 25 }, { scale: 1, y: 0, duration: .44, ease: "back.out(1.3)" }, .14)
      .to(curtain, { autoAlpha: 0, duration: .24 }, "+=1.5");
  })()}>{children ?? <>Get started <ArrowUpRight size={17} /></>}</Link>;
}

export function Navigation() {
  const nav = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState("");
  const [term, setTerm] = useState("");
  const [menu, setMenu] = useState(false);
  const matches = searchItems.filter(([label]) => label.toLowerCase().includes(term.trim().toLowerCase()));
  useEffect(() => {
    const dismiss = (e: PointerEvent) => { if (!nav.current?.contains(e.target as Node)) setPanel(""); };
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") setPanel(""); };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", dismiss); document.removeEventListener("keydown", close); };
  }, []);
  useGSAP(() => {
    if (panel && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .from(".ud-drop", { y: -7, scale: .97, autoAlpha: 0, transformOrigin: "top", duration: .28 })
        .from(".ud-drop a", { y: 10, autoAlpha: 0, stagger: .035, duration: .3 }, .06);
    }
  }, {scope: nav, dependencies: [panel], revertOnUpdate: true});
  function open(mobile: boolean) {
    setPanel(""); setMenu(mobile); setTerm("");
    dialog.current?.showModal();
    requestAnimationFrame(() => dialog.current?.querySelector("input")?.focus());
  }
  return <>
    <header className="ud-nav" ref={nav} onMouseLeave={() => setPanel("")} onClick={() => setPanel("")}>
      <Brand />
      <nav className="ud-rail" aria-label="Main">
        {links.map(([name, href], i) => <a key={name} href={href} data-open={panel === name}
          onMouseEnter={() => setPanel(i < 2 ? name : "")}>{name}</a>)}
        <Account />
      </nav>
      <button className="ud-round ud-find" aria-label="Search" onClick={() => open(false)}><Search size={18} /></button>
      <button className="ud-round ud-menu" aria-label="Menu" onClick={() => open(true)}><Menu size={19} /></button>
      <Enter />
      {panel && <div className="ud-bridge"><div className="ud-drop" key={panel}>
        {panel === "Designs" ? DESIGNS.map(d => <a href={`/apps/${d.app}/index.html`} key={d.app}>
          <div className={"ud-swatch ud-" + d.app}><Phone slug={d.slug} /></div>{d.name}
        </a>) : resources.map(([name, url]) => <Link key={name} href={url}>{name}</Link>)}
      </div></div>}
    </header>
    <dialog className="ud-dialog" ref={dialog} aria-label={menu ? "Menu" : "Search uniDev"}
      onClick={e => { if (e.target === e.currentTarget || (e.target as Element).closest("a")) dialog.current?.close(); }}>
      <div>
        <div className="ud-query">
          {menu ? <strong>Menu</strong> : <><Search size={20} /><input type="search" aria-label="Search" placeholder="Search designs and resources" value={term} onChange={e => setTerm(e.target.value)} /></>}
          <button aria-label="Close" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        {menu ? <>
          {links.map(([name, url]) => <a key={url} href={url}>{name}<ArrowUpRight /></a>)}
          <Account /><button onClick={() => open(false)}>Search <Search size={19} /></button>
        </> : matches.length ? matches.map(([title, url]) =>
          <a href={url} key={title}>{title} <ArrowUpRight size={17} /></a>) : <p>No matches. Try “icons” or “banking”.</p>}
      </div>
    </dialog>
    <div id="ud-curtain" aria-hidden="true"><Friend pose="victory" curtain /></div>
  </>;
}
