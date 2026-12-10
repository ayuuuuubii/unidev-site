"use client";

/**
 * The customer scenario: on the left a short film of a conversation with Claude (the customer says what they sell,
 * shares their Shopify products, Claude finds the products and the brand and says the app is ready), rendered with
 * HyperFrames (motion/claude-chat). It feeds a phone on the right that builds the app: a live "Try the look" runway
 * (Runway.tsx). The film starts when the section comes on screen and loops; the phone goes live when the film says
 * the app is ready. People who ask for less motion see the film's last frame and the finished app.
 */
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/use-browser";
import { safeHref, type Section } from "./doc";
import { ek, T } from "./edit";
import { Runway } from "./Runway";

const FILM = "/home/claude-chat";
// When "Your app is ready" lands in the film, in ms.
const READY = 7300;
const CSS = `
.scn-wire{stroke-dasharray:1;stroke-dashoffset:1}
.scn.live .scn-wire{stroke-dashoffset:0;transition:stroke-dashoffset 1s ease}
.scn-skel{opacity:1}
.scn.live .scn-skel{opacity:0;transition:opacity .5s ease .5s}
.scn-app{opacity:0;transform:scale(.97)}
.scn.live .scn-app{opacity:1;transform:none;transition:opacity .6s ease .5s,transform .7s cubic-bezier(.2,.8,.2,1) .5s}
@media (prefers-reduced-motion:reduce){.scn *{animation:none!important;transition:none!important}}
`;

/** Starts the film once the section is on screen and turns the phone on when the film says the app is ready. */
function useFilm(root: React.RefObject<HTMLDivElement | null>, film: React.RefObject<HTMLVideoElement | null>) {
  const reduced = useReducedMotion();
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      const v = film.current;
      if (!v) return;
      if (e?.isIntersecting) {
        v.play().catch(() => setFailed(true));
        if (!timer) timer = window.setTimeout(() => setLive(true), READY);
      } else v.pause();
    }, { threshold: 0.25 });
    io.observe(el);
    return () => { io.disconnect(); clearTimeout(timer); };
  }, [root, film, reduced]);
  // Reduced motion: no film, the phone is on from the start.
  return { live: live || reduced, still: failed || reduced };
}

export function Features({ s }: { s: Section }) {
  const root = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const { live, still } = useFilm(root, film);
  const p = s.props;
  const brand = p.brand || "Alba";

  return (
    <section {...ek(s)} aria-labelledby={`${s.id}-title`} className="relative px-5 py-20 lg:py-24">
      <style>{CSS}</style>
      <div ref={root} className={`scn ${live ? "live" : ""} mx-auto flex max-w-[1114px] flex-col items-center gap-12`}>
        <div className="flex max-w-[640px] flex-col items-center gap-4 text-center">
          <T s={s} f="title" as="h2" id={`${s.id}-title`} className="text-[clamp(32px,3.6vw,46px)] font-bold leading-[1.1] tracking-[-0.045em] text-[#0F2A22]" />
          <T s={s} f="sub" as="p" className="text-[17px] leading-[27px] text-[#2C4A3F]" />
        </div>

        <div className="grid w-full items-center gap-8 lg:grid-cols-[440px_minmax(0,1fr)_300px] lg:gap-0">
          {/* The conversation with Claude (HyperFrames film, motion/claude-chat) */}
          <figure className="mx-auto w-full max-w-[440px] overflow-hidden rounded-[28px] border border-white/80 bg-[#f6fbf8] shadow-[0_30px_60px_-36px_rgba(6,40,30,.45)]">
            {still ? (
              <img src={`${FILM}.webp`} width={880} height={1200} alt="" className="block h-auto w-full" />
            ) : (
              <video ref={film} src={`${FILM}.mp4`} poster={`${FILM}.webp`} muted loop playsInline preload="metadata" width={880} height={1200} className="block h-auto w-full" aria-hidden="true" />
            )}
            <figcaption className="sr-only">
              A customer tells Claude they sell coats and jackets and shares their Shopify products. Claude finds the products, sets the ALBA brand colours and says the app is ready.
            </figcaption>
          </figure>

          {/* Wires from the conversation to the phone */}
          <svg className="hidden h-[600px] w-full lg:block" viewBox="0 0 200 600" preserveAspectRatio="none" aria-hidden="true">
            {[110, 230, 425, 535].map((y) => (
              <g key={y}>
                <path d={`M0 ${y} C 110 ${y}, 90 300, 200 300`} pathLength={1} className="scn-wire" fill="none" stroke="#0e7c61" strokeOpacity=".45" strokeWidth="1.5" />
                <circle cx="0" cy={y} r="3" fill="#0e7c61" />
              </g>
            ))}
          </svg>

          {/* The phone builds the app, then the app runs */}
          <div className="flex flex-col items-center gap-4">
            <Phone brand={brand} live={live} />
          </div>
        </div>

        <T
          s={s}
          f="cta"
          as="a"
          href={safeHref(p.ctaHref)}
          className="rounded-full bg-[#FF7A1A] px-[22px] py-3 text-[15px] font-semibold text-[#2B1400] transition-colors hover:bg-[#FF8F3D]"
        />
      </div>
    </section>
  );
}

function Phone({ brand, live }: { brand: string; live: boolean }) {
  return (
    <div className="relative h-[620px] w-[300px] shrink-0 rounded-[48px] bg-[#141414] p-[10px] shadow-[0_40px_80px_-30px_rgba(6,40,30,0.55)]">
      <div className="relative size-full overflow-hidden rounded-[38px] bg-white">
        {/* Before the app: a loading skeleton */}
        <div data-on className="scn-skel pointer-events-none absolute inset-0 z-[2000] flex flex-col gap-3 bg-white px-4 pt-16" aria-hidden="true">
          <span className="h-[300px] rounded-2xl bg-[#f0efed]" />
          <span className="h-3 w-1/2 rounded bg-[#f0efed]" />
          <span className="flex gap-2"><span className="h-24 flex-1 rounded-xl bg-[#f0efed]" /><span className="h-24 flex-1 rounded-xl bg-[#f0efed]" /></span>
        </div>
        <div data-on className="scn-app absolute inset-0">
          <Runway brand={brand} active={live} />
        </div>
      </div>
    </div>
  );
}
