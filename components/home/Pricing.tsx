"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useRef } from "react";
import { safeHref, type Section } from "./doc";
import { ek, Img, T } from "./edit";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * "A plan for every stage": three plans in the site's mint palette; the middle one (Pro) is the popular one, on a deep
 * green card. Pro and Max use the flowing gradient button; Free has a plain outlined one.
 * Scroll: the heading rises, the cards deal in from below (the side ones tilt into place), then each card's features
 * tick in one by one; while the section passes, the Pro card drifts slightly against the scroll. Only transforms and
 * opacity are animated. People who ask for less motion get the cards in place, with no movement.
 */
const BUTTON = ["pr-simple", "gradient-button", "gradient-button"];

function Card({ s, n }: { s: Section; n: number }) {
  const popular = n === 2;
  const p = (k: string) => `p${n}${k}`;
  const features = (s.props[p("Features")] ?? "").split("\n").filter(Boolean);
  return (
    <article
      data-card={n}
      className={`pr-card relative flex h-full w-full flex-col items-start gap-[18px] rounded-[28px] px-7 pb-7 pt-8 ${
        popular
          ? "bg-[#0F2A22] text-white shadow-[0_40px_80px_-36px_rgba(6,40,30,.75)] md:-my-4 md:py-11"
          : "border border-[#dcebe3] bg-white/85 text-[#0F2A22] shadow-[0_24px_50px_-34px_rgba(6,40,30,.45)] backdrop-blur-[6px]"
      }`}
    >
      <T s={s} f={p("Name")} as="h3" className="text-[21px] font-semibold tracking-[-0.02em]" />
      <p className="flex items-baseline gap-1.5">
        <T s={s} f={p("Price")} className="text-[52px] font-bold leading-none tracking-[-0.05em]" />
        <span className={`text-[17px] ${popular ? "text-white/70" : "text-[#2C4A3F]"}`}>/mo</span>
      </p>
      <T s={s} f={p("Billed")} as="p" className={`-mt-2 text-[13px] ${popular ? "text-white/65" : "text-[#55705f]"}`} />
      <T s={s} f={p("Blurb")} as="p" className={`text-[15px] leading-[23px] ${popular ? "text-white/85" : "text-[#2C4A3F]"}`} />
      <Link href={safeHref(s.props[p("Href")])} className={`${BUTTON[n - 1]} w-full`}>
        <T s={s} f={p("Cta")} />
      </Link>
      <ul {...ek(s, p("Features"), "box")} className={`flex w-full flex-col gap-3 border-t pt-5 ${popular ? "border-white/15" : "border-[#e3eee8]"}`}>
        {features.map((f, i) => (
          <li key={i} className="pr-feat flex w-full items-start gap-2.5">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className="mt-[3px] shrink-0">
              <circle cx="8" cy="8" r="8" fill={popular ? "#5DC8A0" : "#dff3ea"} />
              <path d="M4.6 8.2l2.2 2.1 4.6-4.6" fill="none" stroke={popular ? "#0F2A22" : "#0e7c61"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className={`min-w-px flex-1 text-[14px] leading-[21px] ${popular ? "text-white/90" : "text-[#2a3a33]"}`}>{f}</span>
          </li>
        ))}
      </ul>
      {popular && (
        <T s={s} f="badge" className="absolute left-1/2 top-[-15px] -translate-x-1/2 whitespace-nowrap rounded-full bg-[#FF7A1A] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#2B1400]" />
      )}
    </article>
  );
}

export function Pricing({ s }: { s: Section }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ motion: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 768px)" }, (ctx) => {
        const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
        if (!motion) return;
        const cards = gsap.utils.toArray<HTMLElement>(".pr-slot"); // the entrance moves the slot, the drift moves the card inside
        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          scrollTrigger: { trigger: ".pr-grid", start: "top 80%", once: true },
        });
        gsap.from(".pr-head > *", {
          y: 40, autoAlpha: 0, duration: 0.8, stagger: 0.12, ease: "power3.out",
          scrollTrigger: { trigger: ".pr-head", start: "top 85%", once: true },
        });
        tl.from(cards, {
          y: 120,
          autoAlpha: 0,
          rotate: (i) => [-6, 0, 6][i] ?? 0,
          xPercent: (i) => [12, 0, -12][i] ?? 0,
          scale: 0.92,
          duration: 1,
          stagger: { each: 0.12, from: "center" },
        })
          .from(".pr-feat", { x: -14, autoAlpha: 0, duration: 0.45, stagger: 0.035 }, "-=0.45")
          .from(".pr-note", { autoAlpha: 0, y: 12, duration: 0.5 }, "<0.3");

        // The popular card drifts a little against the scroll while the section passes (desktop only).
        if (wide) {
          gsap.fromTo(
            '[data-card="2"]',
            { yPercent: 4 },
            { yPercent: -4, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.6 } },
          );
        }
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} {...ek(s)} id={s.id === "pricing" ? "pricing" : undefined} aria-labelledby={`${s.id}-title`} className="relative scroll-mt-4 overflow-hidden px-5 py-[90px] lg:px-[120px]">
      <Img s={s} f="bg" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="relative mx-auto flex max-w-[1114px] flex-col items-center gap-12">
        <div className="pr-head flex flex-col items-center gap-3 text-center">
          <T s={s} f="title" as="h2" id={`${s.id}-title`} className="text-[clamp(36px,3.8vw,54px)] font-bold leading-[1.1] tracking-[-0.048em] text-[#0F2A22]" />
          <T s={s} f="sub" as="p" className="text-[17px] leading-[26px] text-[#2C4A3F]" />
        </div>
        <div className="pr-grid grid w-full grid-cols-1 items-stretch gap-7 pt-4 md:grid-cols-3 md:gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="pr-slot flex">
              <Card s={s} n={n} />
            </div>
          ))}
        </div>
        <T s={s} f="note" as="p" className="pr-note max-w-[620px] text-center text-[13px] leading-[20px] text-[#2C4A3F]" />
      </div>
      <style>{CSS}</style>
    </section>
  );
}

const CSS = `
/* Pro: a gradient that keeps flowing behind the label, with a soft glow under it. */
.gradient-button{position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;padding:16px 32px;font-size:17px;font-weight:700;color:#fff;background:transparent;border:none;cursor:pointer;border-radius:50px;transition:transform .2s ease}
.gradient-button:hover{transform:scale(1.03)}
.gradient-button:active{transform:scale(.98)}
.gradient-button::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;background:linear-gradient(110deg,#FF7A1A,#FF4D8D,#9B5CF6,#22b07d,#FF7A1A);background-size:300% 100%;animation:gb-flow 6s linear infinite}
.gradient-button::after{content:"";position:absolute;inset:8px 14px -10px;z-index:-2;border-radius:inherit;background:inherit;background-image:linear-gradient(110deg,#FF7A1A,#FF4D8D,#9B5CF6,#22b07d);filter:blur(16px);opacity:.55}
.gradient-button:focus-visible{outline:2px solid #fff;outline-offset:3px}
@keyframes gb-flow{to{background-position:300% 0}}

/* Free: a plain outlined button. */
.pr-simple{display:flex;align-items:center;justify-content:center;padding:15px 30px;font-size:17px;font-weight:600;color:#0F2A22;background:#fff;border:1.5px solid #0F2A22;border-radius:50px;transition:background-color .2s,color .2s}
.pr-simple:hover{background:#0F2A22;color:#fff}
.pr-simple:focus-visible{outline:2px solid #0e7c61;outline-offset:3px}

/* Candy buttons kept for use elsewhere: soft "gummy" buttons that squish when pressed. Flavours change only the colours. */
.gummy{--c1:#9af0cd;--c2:#2bb984;--c3:#178a60;--ink:#05301f;position:relative;display:flex;align-items:center;justify-content:center;padding:15px 30px;font-size:17px;font-weight:800;letter-spacing:-.01em;color:var(--ink);border:none;border-radius:999px;cursor:pointer;
  background:radial-gradient(120% 90% at 30% 15%,rgba(255,255,255,.55),transparent 45%),linear-gradient(180deg,var(--c1),var(--c2));
  box-shadow:inset 0 -6px 10px rgba(0,0,0,.16),inset 0 4px 8px rgba(255,255,255,.55),0 4px 0 var(--c3),0 14px 24px -12px var(--c2);
  transition:transform .45s cubic-bezier(.34,1.9,.5,1),box-shadow .2s}
.gummy::after{content:"";position:absolute;top:5px;left:16%;width:38%;height:32%;border-radius:999px;background:rgba(255,255,255,.6);filter:blur(1px);pointer-events:none}
.gummy:hover{transform:scale(1.04,.96)}
.gummy:active{transform:scale(.95,1.05) translateY(3px);box-shadow:inset 0 -4px 8px rgba(0,0,0,.18),inset 0 4px 8px rgba(255,255,255,.55),0 1px 0 var(--c3),0 8px 16px -10px var(--c2);transition-duration:.12s}
.gummy:focus-visible{outline:2px solid var(--c3);outline-offset:3px}
.gummy-cherry{--c1:#ff7a86;--c2:#e01e3c;--c3:#a50f27;--ink:#fff}
.gummy-strawberry{--c1:#ffb3cb;--c2:#f2507f;--c3:#c22f5c;--ink:#4a0b1e}
.gummy-raspberry{--c1:#f07ab8;--c2:#b4247a;--c3:#7d1554;--ink:#fff}
.gummy-lemon{--c1:#fff0a0;--c2:#f5c400;--c3:#c49a00;--ink:#4a3700}
@media (prefers-reduced-motion:reduce){.gradient-button::before{animation:none}.gummy,.gradient-button{transition:none}}
`;
