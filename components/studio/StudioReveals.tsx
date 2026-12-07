"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * The scroll transitions of a studio page. Render it last inside the page, so it runs only once the page's own
 * markup has hydrated (GSAP's start states would otherwise differ from the server HTML).
 * Content is fully visible without JavaScript and under reduced motion; every effect only animates from a start state.
 *
 * Hooks in the markup:
 * - data-reveal          fades and rises into place once when it enters the screen
 * - data-stagger         its direct children do the same, one after another
 * - data-parallax="0.1"  drifts slower than the page while scrolling (fraction of its height)
 * - data-spread          the two phones inside move apart as the section scrolls through
 */
export function StudioReveals() {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, { y: 36, autoAlpha: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 86%", once: true } });
      });
      gsap.utils.toArray<HTMLElement>("[data-stagger]").forEach((el) => {
        gsap.from(Array.from(el.children).filter((c) => !c.classList.contains("st-sr")), {
          y: 40,
          autoAlpha: 0,
          duration: 0.8,
          ease: "power3.out",
          stagger: 0.09,
          scrollTrigger: { trigger: el, start: "top 84%", once: true },
        });
      });
      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
        const amount = Number(el.dataset.parallax) || 0.1;
        gsap.fromTo(el, { yPercent: amount * 100 }, { yPercent: -amount * 100, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.6 } });
      });
      gsap.utils.toArray<HTMLElement>("[data-spread]").forEach((el) => {
        const [a, b] = Array.from(el.children);
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 90%", end: "bottom 40%", scrub: 0.8 } });
        tl.fromTo(a, { x: 46, rotate: 4 }, { x: 0, rotate: -3, ease: "none" }, 0).fromTo(b, { x: -46, rotate: -4 }, { x: 0, rotate: 3, ease: "none" }, 0);
      });
      ScrollTrigger.refresh();
    });
    return () => mm.revert();
  });

  return null;
}
