"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Scroll motion for the homepage. The load moment (the U ribbon unfurling, its fold settling and a
 * live phone rising into it) runs in CSS so it plays at first paint. Here:
 * 1. Scrolling lifts and turns the U, so the hero hands over to the stage below.
 * 2. The violet stage opens from a rounded panel to the full width.
 * With reduced motion nothing moves and everything shows in its final state.
 */
export function StudioMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".studio");
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.add("is-still");
      return;
    }
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.to(".hero-art", {
        yPercent: -14,
        rotate: -5,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.5 },
      });

      gsap.fromTo(
        ".apps",
        { clipPath: "inset(0% 6% 0% 6% round 72px)" },
        {
          clipPath: "inset(0% 0% 0% 0% round 0px)",
          ease: "none",
          scrollTrigger: { trigger: ".apps", start: "top 95%", end: "top 15%", scrub: 0.6 },
        },
      );
    }, root);

    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => ctx.revert();
  }, []);

  return null;
}
