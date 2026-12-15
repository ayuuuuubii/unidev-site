"use client";

import Link from "next/link";
import { useRef } from "react";
import gsap from "gsap";
import { Shape } from "./Shape";

type Props = {
  children: React.ReactNode;
  href?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  /** ink: black pill, amber fill on hover. amber: amber pill, ink fill. outline: white pill, amber fill. */
  variant?: "ink" | "amber" | "outline";
  /** Three little friends jump out from behind the button on hover. Off where there is no room above. */
  burst?: boolean;
  className?: string;
};

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The redesign's button. A circle of colour grows from where the cursor came in and follows it, then shrinks
 * toward where it left; a 3D phone, LOOP and a 3D flower pop out from behind the pill. Mouse only: touch gets
 * the press scale, keyboard gets the filled focus state, reduced motion gets a plain colour change.
 */
export function FlairButton({ children, href, type = "button", onClick, variant = "ink", burst = true, className = "" }: Props) {
  const wrap = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const pop = (sel: string) => wrap.current?.querySelectorAll(sel) ?? [];

  const at = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const mouse = (e: React.PointerEvent) => e.pointerType === "mouse" && !calm();

  const enter = (e: React.PointerEvent<HTMLElement>) => {
    if (!mouse(e)) return;
    const { x, y } = at(e);
    wrap.current?.classList.add("is-on");
    gsap.killTweensOf(fill.current);
    gsap.set(fill.current, { x, y, scale: 0 });
    gsap.to(fill.current, { scale: 1.35, duration: 0.5, ease: "power3.out" });
    if (!burst) return;
    gsap.to(pop(".u-pop-1"), { x: -40, y: -46, scale: 1, rotation: -24, autoAlpha: 1, duration: 0.48, ease: "back.out(2.1)" });
    gsap.to(pop(".u-pop-2"), { x: 6, y: -60, scale: 1, rotation: 12, autoAlpha: 1, duration: 0.52, delay: 0.03, ease: "back.out(2.2)" });
    gsap.to(pop(".u-pop-3"), { x: 48, y: -42, scale: 1, rotation: 135, autoAlpha: 1, duration: 0.5, delay: 0.05, ease: "back.out(2)" });
  };
  const move = (e: React.PointerEvent<HTMLElement>) => {
    if (!mouse(e)) return;
    const { x, y } = at(e);
    gsap.to(fill.current, { x, y, duration: 0.25, ease: "power2.out", overwrite: "auto" });
  };
  const leave = (e: React.PointerEvent<HTMLElement>) => {
    if (!mouse(e)) return;
    const { x, y } = at(e);
    wrap.current?.classList.remove("is-on");
    gsap.to(fill.current, { x, y, scale: 0, duration: 0.36, ease: "power2.in" });
    if (burst) gsap.to(pop(".u-pop"), { x: 0, y: 8, scale: 0, rotation: 0, autoAlpha: 0, duration: 0.28, ease: "power2.in" });
  };

  const cls = `u-fbtn u-fbtn-${variant} ${className}`;
  const inner = (
    <>
      <span ref={fill} aria-hidden="true" className="u-fbtn-fill" />
      <span className="u-fbtn-label">{children}</span>
    </>
  );
  const handlers = { onPointerEnter: enter, onPointerMove: move, onPointerLeave: leave, onClick };

  return (
    <span ref={wrap} className="u-flair">
      {burst && (
        <span aria-hidden="true" className="u-pops">
          <Shape shape="phone" className="u-pop u-pop-1" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/studio/loop/loop-wave.webp" alt="" width={51} height={56} className="u-pop u-pop-2 u-pixel" />
          <Shape shape="flower" className="u-pop u-pop-3" />
        </span>
      )}
      {href ? (
        <Link href={href} className={cls} {...handlers}>{inner}</Link>
      ) : (
        <button type={type} className={cls} {...handlers}>{inner}</button>
      )}
    </span>
  );
}
