"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollSmoother);

/**
 * Smooth scrolling and gliding in-page links for the studio pages (off under reduced motion).
 * The scroll transitions live in StudioReveals, rendered by each page.
 */
export function StudioMotion({ children }: { children: React.ReactNode }) {
  const wrapper = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const smoother = ScrollSmoother.create({
          wrapper: wrapper.current!,
          content: wrapper.current!.firstElementChild as HTMLElement,
          smooth: 1.1,
          smoothTouch: false,
          effects: false,
          normalizeScroll: false,
        });

        // In-page links glide to their section, below the fixed header.
        const onClick = (e: MouseEvent) => {
          const a = (e.target as Element).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
          if (!a) return;
          const id = a.getAttribute("href")!.slice(1);
          const target = id && document.getElementById(id);
          if (!target) return;
          e.preventDefault();
          smoother.scrollTo(target, true, "top 88px");
          history.replaceState(null, "", `#${id}`);
          if (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) setTimeout(() => target.focus({ preventScroll: true }), 900);
        };
        document.addEventListener("click", onClick);

        // Images and fonts change the page height after load.
        const refresh = () => ScrollTrigger.refresh();
        window.addEventListener("load", refresh);
        document.fonts?.ready.then(refresh);

        return () => {
          document.removeEventListener("click", onClick);
          window.removeEventListener("load", refresh);
          smoother.kill();
        };
      });
      return () => mm.revert();
    },
    { scope: wrapper },
  );

  return (
    <div ref={wrapper} id="st-smooth">
      <div>{children}</div>
    </div>
  );
}
