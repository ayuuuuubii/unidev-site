"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowUp, Box, LayoutDashboard, PanelsTopLeft, Smartphone, Waves } from "lucide-react";
import { Uni } from "./Uni";
import { FloatingIcons } from "./FloatingIcons";
import { HERO } from "./site-config";
import type { UniAction } from "./uni-draw";

gsap.registerPlugin(useGSAP);

// Words, examples and chips live in site-config.ts (HERO).
const EXAMPLES = HERO.examples;
const KIND_ICONS = { phone: Smartphone, landing: PanelsTopLeft, dashboard: LayoutDashboard, motion: Waves, three: Box };
const KINDS = HERO.kinds.map((k) => ({ ...k, Icon: KIND_ICONS[k.icon] }));
const HEADLINE = HERO.headline;

/** The hero: one prompt box with Uni sitting on its edge, typed example briefs, and the kind chips. */
export function PromptHero() {
  const [value, setValue] = useState("");
  const [typed, setTyped] = useState("");
  const [touched, setTouched] = useState(false);
  const [uni, setUni] = useState<{ action: UniAction; loops?: number }>({ action: "Hello", loops: 2 });
  const [notice, setNotice] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const root = useRef<HTMLElement>(null);
  const arrow = useRef<SVGSVGElement>(null);

  // The page's one orchestrated entrance.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({ defaults: { ease: "power4.out" } })
          .from(".st-float", { autoAlpha: 0, scale: 0.6, duration: 1.1, stagger: 0.06, ease: "back.out(1.6)" }, 0.3)
          .from(".st-word", { yPercent: 110, duration: 1, stagger: 0.07 }, 0.1)
          .from(".st-hero-sub", { y: 18, autoAlpha: 0, duration: 0.9 }, 0.45)
          .from(".st-prompt", { y: 30, autoAlpha: 0, scale: 0.97, duration: 1 }, 0.55)
          .from(".st-kinds li", { y: 14, autoAlpha: 0, duration: 0.6, stagger: 0.05 }, 0.8)
          .from(".st-hero-note", { autoAlpha: 0, duration: 0.6 }, 1);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  // Type and erase the example briefs until the visitor clicks or types.
  useEffect(() => {
    if (touched) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(() => setTyped(EXAMPLES[0]), 0);
      return () => clearTimeout(t);
    }
    let i = 0,
      n = 0,
      dir = 1,
      t: ReturnType<typeof setTimeout>;
    const step = () => {
      const text = EXAMPLES[i];
      n += dir;
      setTyped(text.slice(0, n));
      if (dir === 1 && n >= text.length) {
        dir = -1;
        t = setTimeout(step, 2200);
        return;
      }
      if (dir === -1 && n <= 0) {
        dir = 1;
        i = (i + 1) % EXAMPLES.length;
        t = setTimeout(step, 400);
        return;
      }
      t = setTimeout(step, dir === 1 ? 38 : 14);
    };
    t = setTimeout(step, 1400);
    return () => clearTimeout(t);
  }, [touched]);

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) {
      box.current?.focus();
      setUni({ action: "Asking", loops: 3 });
      return;
    }
    // The arrow leaves and comes back, like a message being sent.
    if (arrow.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap
        .timeline()
        .to(arrow.current, { y: -26, autoAlpha: 0, duration: 0.28, ease: "power2.in" })
        .set(arrow.current, { y: 22 })
        .to(arrow.current, { y: 0, autoAlpha: 1, duration: 0.45, ease: "back.out(2)" });
    }
    // No AI is connected in this preview: ask the visitor to connect one first, keeping their prompt.
    try {
      sessionStorage.setItem("studio-prompt", value);
    } catch {}
    setNotice(true);
    setUni({ action: "Asking", loops: 3 });
  };

  return (
    <section className="st-hero" aria-labelledby="hero-title" ref={root}>
      <FloatingIcons />
      <div className="st-hero-copy">
        <h1 id="hero-title" aria-label={HEADLINE}>
          {HEADLINE.split(" ").map((w, i, all) => (
            <span key={i} aria-hidden="true">
              <span className="st-word-mask">
                <span className="st-word">{w}</span>
              </span>
              {i < all.length - 1 ? " " : null}
            </span>
          ))}
        </h1>
        <p className="st-hero-sub">
          {HERO.sub}
        </p>
      </div>

      <form className="st-prompt" onSubmit={create}>
        <Uni action={uni.action} loops={uni.loops} onDone={() => setUni({ action: "Idle" })} className="st-prompt-uni" />
        <FloatingIcons mini />
        <label htmlFor="prompt" className="st-sr">
          Describe your app
        </label>
        <textarea
          id="prompt"
          ref={box}
          rows={2}
          value={value}
          placeholder={touched ? "Describe your app…" : typed}
          onFocus={() => setTouched(true)}
          onChange={(e) => {
            setTouched(true);
            setValue(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <div className="st-prompt-row">
          <span className="st-prompt-kind">
            <Smartphone aria-hidden="true" size={15} />
            Mobile app · iOS and Android
          </span>
          <button type="submit" className="st-send" aria-label="Create">
            <ArrowUp ref={arrow} aria-hidden="true" size={20} strokeWidth={2.4} />
          </button>
        </div>
      </form>

      {notice && (
        <p className="st-notice" role="status">
          Connect your AI first. Your prompt is kept. <a href="#connect">Connect your AI</a>
        </p>
      )}

      <ul className="st-kinds" aria-label="What the studio makes">
        {KINDS.map(({ label, live, Icon }) => (
          <li key={label} className={live ? "on" : undefined}>
            <Icon aria-hidden="true" size={15} />
            {label}
            {!live && <span>Soon</span>}
          </li>
        ))}
      </ul>
      <p className="st-hero-note">{HERO.note}</p>
    </section>
  );
}
