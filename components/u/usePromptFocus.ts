"use client";

import { useEffect } from "react";
import { activeLenis } from "./UMotion";

/**
 * "Get started", "Start free" and "Start designing" link to #prompt, the whole hero. On a laptop screen the hero's
 * top can sit far above the prompt box, so following the link left the box below the fold. On the home page these
 * links now bring the prompt box itself into view and put the cursor in it (a deliberate click, so opening the
 * phone keyboard is expected). Arriving with /#prompt in the address only scrolls, so no keyboard pops up on load.
 */
export function usePromptFocus() {
  useEffect(() => {
    const box = () => document.getElementById("u-prompt") as HTMLTextAreaElement | null;
    const reveal = (focus: boolean) => {
      const el = box();
      if (!el) return false;
      const r = el.getBoundingClientRect();
      // Centre the box, but keep its send button (just below) on screen too.
      const target = Math.max(0, window.scrollY + r.top - Math.max(96, (window.innerHeight - r.height) / 2 - 40));
      const done = () => { if (focus) el.focus({ preventScroll: true }); };
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (activeLenis && !calm) activeLenis.scrollTo(target, { duration: 0.9, onComplete: done });
      else { window.scrollTo({ top: target, behavior: calm ? "auto" : "smooth" }); window.setTimeout(done, calm ? 0 : 450); }
      return true;
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.closest("[data-editing]")) return;
      const url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || url.hash !== "#prompt") return;
      if (reveal(true)) {
        e.preventDefault();
        e.stopPropagation(); // Lenis's own anchor handling would scroll to the hero's top instead.
      }
    };
    document.addEventListener("click", onClick, true);

    // A direct visit to /#prompt: wait for the layout (fonts, the composer) to settle, then show the box.
    let t = 0;
    if (location.hash === "#prompt") t = window.setTimeout(() => reveal(false), 350);
    return () => { document.removeEventListener("click", onClick, true); window.clearTimeout(t); };
  }, []);
}
