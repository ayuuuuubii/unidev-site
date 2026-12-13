"use client";

import gsap from "gsap";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { LAUNCH_EVENT, type LaunchDetail } from "./launch";
import { StudioShell } from "./StudioShell";

/**
 * Mounted on the home page. When a prompt box launches the studio, the box grows into the full-screen studio: a
 * clip-path opens from the box's own rectangle and corners to the whole window, then the studio's bars and panels
 * fade in. The address becomes /studio/new (a real page, so reload and sharing work); Back plays it in reverse.
 * People who ask for less motion get the studio at once.
 */
export function StudioPortal() {
  const [launch, setLaunch] = useState<LaunchDetail | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const from = useRef<LaunchDetail["from"]>(null);
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  const clip = (p: number) => clipAt(from.current, p);

  // Open: play the transition once the layer is in the page.
  useEffect(() => {
    const el = layer.current;
    if (!launch || !el) return;
    document.documentElement.style.overflow = "hidden";
    const parts = el.querySelectorAll(".st-in, .st-board");
    if (reduce() || !from.current) {
      el.style.clipPath = "none";
      return;
    }
    const s = { p: 0 };
    const tl = gsap.timeline();
    gsap.set(parts, { autoAlpha: 0 });
    tl.to(s, { p: 1, duration: 0.75, ease: "power3.inOut", onUpdate: () => { el.style.clipPath = clip(s.p); } })
      .set(el, { clipPath: "none" })
      .to(parts, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.08, ease: "power2.out" }, "-=0.2");
    // Background tabs can throttle the GSAP clock. Never leave the composer covered.
    const finish = window.setTimeout(() => { if (tl.progress()<1) tl.progress(1); }, 1650);
    const t = setTimeout(() => {
      if (matchMedia("(pointer:fine)").matches) el.querySelector<HTMLTextAreaElement>("#st-chat")?.focus({ preventScroll: true });
    }, 900);
    return () => { tl.kill(); clearTimeout(t); clearTimeout(finish); };
  }, [launch]);

  // Close: shrink back into the prompt box, then remove the layer.
  const close = (pushBack = true) => {
    const el = layer.current;
    const done = () => {
      setLaunch(null);
      document.documentElement.style.overflow = "";
    };
    if (pushBack && location.pathname === "/studio/new") history.back();
    if (!el || reduce() || !from.current) return done();
    const s = { p: 1 };
    gsap.to(s, { p: 0, duration: 0.55, ease: "power3.inOut", onUpdate: () => { el.style.clipPath = clip(s.p); }, onComplete: done });
  };

  // Back closes the studio. The listeners are added once; onPop always calls the latest close.
  const onPop = useEffectEvent(() => close(false));
  useEffect(() => {
    const onLaunch = (e: Event) => {
      const d = (e as CustomEvent<LaunchDetail>).detail;
      from.current = d.from;
      setLaunch(d);
      history.pushState({ studio: true }, "", "/studio/new");
    };
    const pop = () => onPop();
    window.addEventListener(LAUNCH_EVENT, onLaunch);
    window.addEventListener("popstate", pop);
    return () => {
      window.removeEventListener(LAUNCH_EVENT, onLaunch);
      window.removeEventListener("popstate", pop);
    };
  }, []);

  if (!launch) return null;
  return (
    <div ref={layer} role="dialog" aria-modal="true" aria-label="uniDev Studio" className="fixed inset-0 z-[100]" style={{ clipPath: clipAt(launch.from, 0) }}>
      <StudioShell prompt={launch.prompt} refApp={launch.ref} onClose={() => close(true)} />
    </div>
  );
}

/** The clip-path between the prompt box's rectangle (p = 0) and the whole window (p = 1). */
function clipAt(f: LaunchDetail["from"], p: number) {
  if (!f) return `inset(0 round 0px)`;
  const W = innerWidth, H = innerHeight;
  const t = f.y * (1 - p), l = f.x * (1 - p);
  const b = (H - f.y - f.h) * (1 - p), r = (W - f.x - f.w) * (1 - p);
  return `inset(${t}px ${r}px ${b}px ${l}px round ${f.r * (1 - p)}px)`;
}
