"use client";

import { useEffect } from "react";
import gsap from "gsap";

const SELECTOR = ".btn, .pc-cta";
const MAX = 6; // px the button can lean toward the cursor

/** Buttons lean a few pixels toward the cursor and spring back when it leaves. Mouse and trackpad only, off for reduced motion. */
export function MagneticButtons() {
  useEffect(() => {
    const ok = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    if (!ok.matches) return;

    let active: HTMLElement | null = null;

    const release = (el: HTMLElement) => {
      gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.45)", overwrite: true });
    };

    // One listener for the whole page, so buttons added later work too.
    const move = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>(SELECTOR) ?? null;
      if (active && active !== el) release(active);
      active = el;
      if (!el || (el as HTMLButtonElement).disabled) return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      gsap.to(el, { x: dx * MAX, y: dy * MAX * 0.6, duration: 0.5, ease: "power3.out", overwrite: true });
    };
    const out = () => {
      if (active) release(active);
      active = null;
    };

    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", out);
    window.addEventListener("blur", out);
    return () => {
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", out);
      window.removeEventListener("blur", out);
    };
  }, []);

  return null;
}
