"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

/**
 * The studio's signature: the page behaves like a Figma canvas. Hovering a part of the page draws a selection box
 * with corner handles and a tag naming the layer and its size, the way Figma shows a selected frame.
 * Mouse and trackpad only; under reduced motion the box jumps instead of gliding. Purely visual: it never takes clicks.
 *
 * A part is selectable when it matches TARGETS; data-layer="Name" on an element names it, otherwise NAMES does.
 */
const TARGETS = [
  "[data-layer]",
  ".st-prompt",
  ".st-card",
  ".st-phone",
  ".st-btn",
  ".st-how li",
  ".st-docs dl > div",
  ".st-layers-panel",
  ".st-sheet h2",
  ".st-hero h1",
].join(",");

const NAMES: [string, string][] = [
  [".st-prompt", "Prompt box"],
  [".st-card", "App card"],
  [".st-phone-android", "Android frame"],
  [".st-phone", "iPhone frame"],
  [".st-btn", "Button"],
  [".st-how li", "Step"],
  [".st-docs dl > div", "Question"],
  [".st-layers-panel", "Layers panel"],
  ["h1", "Headline"],
  ["h2", "Heading"],
];

function nameOf(el: Element) {
  const own = el.getAttribute("data-layer");
  if (own) return own;
  for (const [sel, name] of NAMES) if (el.matches(sel)) return name;
  return "Frame";
}

export function SelectionCursor() {
  const box = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState({ name: "", w: 0, h: 0 });
  const [on, setOn] = useState(false);

  useEffect(() => {
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    if (!fine.matches || !box.current) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = box.current;
    const d = reduce ? 0 : 0.32;
    const to = {
      x: gsap.quickTo(el, "x", { duration: d, ease: "power3.out" }),
      y: gsap.quickTo(el, "y", { duration: d, ease: "power3.out" }),
      w: gsap.quickTo(el, "width", { duration: d, ease: "power3.out" }),
      h: gsap.quickTo(el, "height", { duration: d, ease: "power3.out" }),
    };
    let target: Element | null = null;
    let raf = 0;
    let first = true;

    // Follow the target every frame while one is hovered, since smooth scrolling moves it under the pointer.
    const track = () => {
      if (!target) return;
      const r = target.getBoundingClientRect();
      if (first) {
        gsap.set(el, { x: r.left - 4, y: r.top - 4, width: r.width + 8, height: r.height + 8 });
        first = false;
      } else {
        to.x(r.left - 4);
        to.y(r.top - 4);
        to.w(r.width + 8);
        to.h(r.height + 8);
      }
      raf = requestAnimationFrame(track);
    };

    const onOver = (e: PointerEvent) => {
      const t = (e.target as Element | null)?.closest?.(TARGETS) ?? null;
      if (t === target) return;
      cancelAnimationFrame(raf);
      target = t;
      if (!t) {
        setOn(false);
        first = true;
        return;
      }
      const r = t.getBoundingClientRect();
      setLabel({ name: nameOf(t), w: Math.round(r.width), h: Math.round(r.height) });
      setOn(true);
      track();
    };
    const onLeave = () => {
      cancelAnimationFrame(raf);
      target = null;
      first = true;
      setOn(false);
    };

    document.addEventListener("pointerover", onOver);
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={box}
      aria-hidden="true"
      className={`pointer-events-none fixed left-0 top-0 z-[60] rounded-[3px] border-[1.5px] border-select transition-opacity duration-200 ${on ? "opacity-100" : "opacity-0"}`}
      style={{ width: 0, height: 0 }}
    >
      {(["-left-[4px] -top-[4px]", "-right-[4px] -top-[4px]", "-left-[4px] -bottom-[4px]", "-right-[4px] -bottom-[4px]"] as const).map((pos) => (
        <span key={pos} className={`absolute ${pos} size-[7px] border-[1.5px] border-select bg-white`} />
      ))}
      <span className="absolute -top-[22px] left-[-1.5px] whitespace-nowrap rounded-[3px] bg-select px-1.5 py-[2px] text-[11px] font-medium leading-4 text-white">
        {label.name}
      </span>
      <span className="absolute -bottom-[24px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[3px] bg-select px-1.5 py-[2px] text-[11px] font-medium tabular-nums leading-4 text-white">
        {label.w} × {label.h}
      </span>
    </div>
  );
}
