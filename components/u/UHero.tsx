"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { useGSAP } from "@gsap/react";
import { Shape, type ShapeName } from "./Shape";
import { PromptRadialFan } from "./PromptRadialFan";
import { ULoopHang } from "./ULoopHang";
import type { Section } from "../home/doc";
import { ek } from "../home/edit";
import { usePromptFocus } from "./usePromptFocus";

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrambleTextPlugin);

/**
 * The intro after gsap.com: a 3D shape holds a letter's place for a moment, then the letter rolls in under it.
 * Key: "line-index". STAND is the shape that stands in; ACCENT is the shape that stays on a letter afterwards.
 */
const STAND: Record<string, ShapeName> = { "0-2": "flower", "1-2": "bolt", "1-5": "heart", "2-1": "star" };
const ACCENT: Record<string, ShapeName> = { "0-3": "flower", "1-3": "squiggle", "2-2": "star" };
/** Where a stand-in shape flies to once its letter is in. */
const FLIES_TO: Record<string, string> = { "0-2": "0-3", "2-1": "2-2" };
/** Look-alike glyphs a letter briefly turns into while the page sits still: the word stays readable. */
const ALT: Record<string, string> = { i: "!" };

function Line({ text, line, className, mark }: { text: string; line: number; className: string; mark?: ReturnType<typeof ek> }) {
  return (
    <span className={`u-mega-line ${className}`} aria-hidden="true" {...mark}>
      {[...text].map((ch, i) => {
        if (ch === " ") return <span key={i} className="u-sp"> </span>;
        const k = `${line}-${i}`;
        const stand = STAND[k];
        const accent = ACCENT[k];
        return (
          <span key={i} className="u-ch" data-k={k}>
            <span className="u-ch-clip">
              <span className="u-ch-in" data-ch={ch}>{ch}</span>
              {stand && <Shape shape={stand} className="u-stand" />}
            </span>
            {accent && (
              <span className={`u-acc u-acc-${accent}`} data-k={k}>
                <Shape shape={accent} className="u-deco" />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

/**
 * The new home hero, after gsap.com: a giant headline whose letters scramble into place, 3D shapes that sit on
 * and inside the words, letters that take turns becoming shapes, and lines that drift apart as you scroll.
 * Reduced motion: everything is simply there. Sending the prompt opens the studio, like the current home page.
 */
export function UHero({ s }: { s: Section }) {
  const p = s.props;
  const label = [p.line1, p.line2, p.line3, p.chip].filter(Boolean).join(" ");
  const root = useRef<HTMLElement>(null);
  usePromptFocus();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(root);
        const chars = q(".u-ch");
        const box = (el: Element) => el.getBoundingClientRect();
        const clips = q(".u-ch-clip");
        gsap.set(q(".u-ch-in"), { yPercent: 110 });
        gsap.set(q(".u-acc"), { autoAlpha: 0 });
        gsap.set(q(".u-chip"), { autoAlpha: 0 });

        // One letter after another, in reading order. Each rolls up through its slot like a fruit machine,
        // passing a few wrong characters on the way. A stand-in shape pops into some slots first.
        // Paused until the display font is in, so no letter jumps when Archivo replaces the fallback font.
        const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
        tl.set(q(".u-mega"), { autoAlpha: 1 }, 0);
        let t = 0.15;
        chars.forEach((c) => {
          const k = c.getAttribute("data-k") ?? "";
          const letter = c.querySelector(".u-ch-in")!;
          const stand = c.querySelector(".u-stand");
          const ch = letter.getAttribute("data-ch") ?? "";
          // The letter after a stand-in comes in later, but the next letters do not wait for it.
          let at = t;
          if (stand) {
            tl.fromTo(stand, { autoAlpha: 0, scale: 0, rotation: -120 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.38, ease: "back.out(2.2)" }, t);
            at = t + 0.5;
            const to = FLIES_TO[k] && root.current?.querySelector(`.u-acc[data-k="${FLIES_TO[k]}"]`);
            if (to) {
              // The shape leaves the slot and lands on its letter: the accent starts where the stand-in was.
              tl.set(stand, { autoAlpha: 0 }, at).fromTo(
                to,
                {
                  autoAlpha: 1,
                  x: () => { const a = box(c.querySelector(".u-ch-clip")!), b = box(to); return a.left + a.width / 2 - (b.left + b.width / 2); },
                  y: () => { const a = box(c.querySelector(".u-ch-clip")!), b = box(to); return a.top + a.height / 2 - (b.top + b.height / 2); },
                  scale: 1.8,
                  rotation: -90,
                },
                { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.75, ease: "back.out(1.6)", immediateRender: false },
                at,
              );
            } else {
              tl.to(stand, { yPercent: -120, autoAlpha: 0, scale: 0.5, duration: 0.3, ease: "power2.in" }, at);
            }
          }
          tl.to(letter, { yPercent: 0, duration: 0.7, ease: "expo.out" }, at).to(letter, { duration: 0.4, scrambleText: { text: ch, chars: "0123456789", speed: 1 } }, at);
          t += 0.06;
        });
        t += 0.5;
        // Accents without a stand-in just pop onto their letter once it is in.
        q(".u-acc").forEach((el) => {
          const k = el.getAttribute("data-k");
          if (Object.values(FLIES_TO).includes(k ?? "")) return;
          tl.fromTo(el, { autoAlpha: 0, scale: 0, rotation: -60 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.7, ease: "back.out(2)" }, t - 0.2);
        });
        tl.fromTo(q(".u-chip-bg"), { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, duration: 0.8, ease: "expo.out" }, t - 0.1)
          .set(q(".u-chip"), { autoAlpha: 1 }, "<")
          .fromTo(q(".u-chip"), { rotation: 6 }, { rotation: -3, duration: 0.9, ease: "back.out(2.4)" }, "<")
          .fromTo(q(".u-in"), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.1 }, t)
          .fromTo(q(".u-hang"), { yPercent: -140 }, { yPercent: 0, duration: 1.1, ease: "elastic.out(1, 0.5)" }, t + 0.2);

        // Idle life, small enough that the words always read: the flower turns, the squiggle stretches, the star
        // rocks, and now and then an i flips to ! and back.
        const idle = t + 0.8;
        const loops = [
          gsap.to(q(".u-acc-flower .u-deco"), { rotation: 360, duration: 9, repeat: -1, ease: "none", paused: true }),
          gsap.to(q(".u-acc-squiggle .u-deco"), { scaleY: 1.25, y: "8%", duration: 0.9, repeat: -1, yoyo: true, ease: "sine.inOut", transformOrigin: "50% 0%", paused: true }),
          gsap.to(q(".u-acc-star .u-deco"), { rotation: 18, duration: 1.6, repeat: -1, yoyo: true, ease: "sine.inOut", paused: true }),
        ];

        // Only the i in "with" flips; "Design" always reads as a word.
        const flippable = q(".u-ch-in").filter((el) => ALT[el.getAttribute("data-ch") ?? ""] && !el.closest(".l1"));
        let next: gsap.core.Tween | gsap.core.Timeline | null = null;
        let last = -1;
        const flip = () => {
          let n = Math.floor(Math.random() * flippable.length);
          if (n === last) n = (n + 1) % flippable.length;
          last = n;
          const el = flippable[n];
          const ch = el.getAttribute("data-ch") ?? "";
          const clip = el.parentElement as HTMLElement;
          // As on gsap.com: the i squashes into a dash and springs up as "!", then back. It never leaves its slot,
          // and the slot keeps its width, so the rest of the word stays still.
          clip.style.width = `${clip.offsetWidth}px`;
          const squash = { scaleY: 0.12, duration: 0.16, ease: "power2.in", transformOrigin: "50% 72%" };
          const spring = { scaleY: 1, duration: 0.5, ease: "elastic.out(1, 0.45)" };
          next = gsap
            .timeline({
              onComplete: () => {
                clip.style.width = "";
                next = gsap.delayedCall(1.8 + Math.random() * 1.8, flip);
              },
            })
            .to(el, { ...squash, onComplete: () => { el.textContent = ALT[ch]; } })
            .to(el, spring)
            .to(el, { ...squash, onComplete: () => { el.textContent = ch; } }, "+=1")
            .to(el, spring);
        };
        tl.call(() => {
          clips.forEach((c) => { c.style.width = ""; });
          loops.forEach((l) => l.play());
          if (flippable.length) next = gsap.delayedCall(0.6, flip);
        }, [], idle);

        // Start once the font is ready (the inline style hides the headline until then; 2.5 s at most). Each slot
        // keeps its width while the wrong characters roll past, so neighbouring letters do not shift.
        let started = false;
        const start = () => {
          if (started) return;
          started = true;
          clips.forEach((c) => { c.style.width = `${c.offsetWidth}px`; });
          tl.play();
        };
        document.fonts.ready.then(start);
        const fallback = gsap.delayedCall(2.5, start);

        // Scrolling away pulls the lines apart.
        gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 1 } })
          .to(q(".l1"), { xPercent: -14, ease: "none" }, 0)
          .to(q(".l2"), { xPercent: 10, ease: "none" }, 0)
          .to(q(".l3"), { xPercent: -6, ease: "none" }, 0)
          .to(q(".u-hang"), { y: 260, ease: "none" }, 0);

        return () => {
          started = true;
          fallback.kill();
          next?.kill();
          clips.forEach((c) => { c.style.width = ""; });
          q(".u-ch-in").forEach((el) => { el.textContent = el.getAttribute("data-ch"); });
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="prompt" aria-labelledby="u-hero-title" className="u-hero" {...ek(s)}>
      <div className="u-wrap relative">
        <ULoopHang />
        <h1 id="u-hero-title" className="u-mega u-display" aria-label={label}>
          <Line text={p.line1} line={0} className="l1" mark={ek(s, "line1", "text")} />
          <Line text={p.line2} line={1} className="l2" mark={ek(s, "line2", "text")} />
          <span className="u-mega-line l3" aria-hidden="true">
            <Line text={p.line3} line={2} className="u-inline" mark={ek(s, "line3", "text")} />{" "}
            <span className="u-chip">
              <span className="u-chip-bg" />
              <span className="u-chip-text" {...ek(s, "chip", "text")}>{p.chip}</span>
            </span>
          </span>
        </h1>

        <div className="u-hero-foot">
          <div className="min-w-0">
            <p className="u-hero-sub u-in" {...ek(s, "sub", "text")}>{p.sub}</p>
            <div className="u-in mt-[22px]">
              <PromptRadialFan />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
