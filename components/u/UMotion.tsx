"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

/** The page's Lenis instance while one runs, so other parts can scroll with it instead of fighting it. */
export let activeLenis: Lenis | null = null;

/**
 * Smooth scrolling for the redesign (Lenis), driven by GSAP's ticker so ScrollTrigger scenes stay in step.
 * People who ask for less motion keep the browser's own scrolling.
 */
export function UMotion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9, anchors: true });
    activeLenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("load", refresh);
      if (activeLenis === lenis) activeLenis = null;
      lenis.destroy();
    };
  }, []);
  return null;
}
