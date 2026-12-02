"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, BadgeCheck, CreditCard, FolderArchive, Moon, Receipt, Smartphone } from "lucide-react";

/* ───────── Content ───────── */

type Card = { kind: "tpl"; title: string; sub: string; c: string; dark?: boolean };

const CARDS: Card[] = [
  { kind: "tpl", title: "Portfolio", sub: "Light theme", c: "var(--peach)" },
  { kind: "tpl", title: "Agency", sub: "Dark theme", c: "var(--ice)", dark: true },
  { kind: "tpl", title: "SaaS launch", sub: "Light theme", c: "var(--butter)" },
  { kind: "tpl", title: "Portfolio", sub: "Dark theme", c: "var(--orchid)", dark: true },
  { kind: "tpl", title: "Agency", sub: "Light theme", c: "var(--peri)" },
  { kind: "tpl", title: "SaaS launch", sub: "Dark theme", c: "var(--lav)", dark: true },
];

/* 7×7 pixel icons shown before the headline types in: browser, cart, bolt, chat, chart, gear, heart */
const ICONS = [
  ["1111111", "1000001", "1111111", "1000001", "1011101", "1000001", "1111111"],
  ["1100000", "0111111", "0100001", "0100010", "0111110", "0000000", "0010100"],
  ["0001110", "0011100", "0111000", "1111110", "0001110", "0011100", "0111000"],
  ["1111111", "1000001", "1010101", "1000001", "1111111", "0110000", "0100000"],
  ["0000011", "0000011", "0001111", "0001111", "0111111", "0111111", "1111111"],
  ["0011100", "0111110", "1100011", "1100011", "1100011", "0111110", "0011100"],
  ["0110110", "1111111", "1111111", "1111111", "0111110", "0011100", "0001000"],
];
const ICON_TINTS = ["var(--peri)", "var(--peach)", "var(--butter)", "var(--lav)", "var(--ice)", "var(--orchid)", "var(--peach)"];

const HEADLINE = "Built to launch.";

const STICKERS = [
  { label: "ZIP download", Icon: FolderArchive, c: "var(--peri)", left: "6%", top: "-34%", r: -6 },
  { label: "Light and dark", Icon: Moon, c: "var(--lav)", left: "24%", top: "108%", r: 5 },
  { label: "Every file editable", Icon: BadgeCheck, c: "var(--butter)", left: "41%", top: "-30%", r: 4 },
  { label: "Responsive", Icon: Smartphone, c: "var(--orchid)", left: "58%", top: "112%", r: -5 },
  { label: "Paddle checkout", Icon: CreditCard, c: "var(--peach)", left: "74%", top: "-36%", r: -3 },
  { label: "VAT handled for you", Icon: Receipt, c: "var(--ice)", left: "88%", top: "106%", r: 6 },
];

/* ───────── Small pieces ───────── */

function PixelIcon({ rows, tint }: { rows: string[]; tint: string }) {
  return (
    <svg viewBox="-1 -1 9 9" aria-hidden="true">
      <rect className="tile" x="-1" y="-1" width="9" height="9" rx="1.6" style={{ fill: tint }} />
      {rows.flatMap((row, y) =>
        [...row].map((bit, x) => (bit === "1" ? <rect key={`${x}-${y}`} className="px" x={x} y={y} width="0.92" height="0.92" rx="0.12" /> : null)),
      )}
    </svg>
  );
}

const SLUG: Record<string, string> = { Portfolio: "portfolio", Agency: "agency", "SaaS launch": "saas" };
/* Which part of the tall phone screenshot each card frames (object-position y) */
const FOCUS: Record<string, string> = { portfolio: "46%", agency: "40%", saas: "6%" };

/* Real phone screenshot of the template, captured by scripts/shots.mjs */
function CardUI({ card }: { card: Card }) {
  const theme = card.dark ? "dark" : "light";
  return (
    <div className={`ui ui-shot${card.dark ? " is-dark" : ""}`}>
      <img
        style={{ objectPosition: `50% ${FOCUS[SLUG[card.title]]}` }}
        src={`/shots/${SLUG[card.title]}-${theme}-phone.webp`} alt="" width={1040} height={2133} decoding="async" draggable={false} />
    </div>
  );
}

/* Real desktop screenshots that take turns inside one browser window */
const SITES = [
  { shot: "portfolio-light", url: "alexmorgan.design" },
  { shot: "agency-dark", url: "northlight.studio" },
  { shot: "saas-dark", url: "getpulse.app" },
];

function Browser() {
  return (
    <div className="browser" aria-hidden="true">
      <div className="b-bar">
        <i />
        <i />
        <i />
        <span className="b-url">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <span className="b-urls">
            {SITES.map((s, i) => (
              <span key={s.url} className="b-cycle" style={{ "--i": i } as React.CSSProperties}>
                {s.url}
              </span>
            ))}
          </span>
        </span>
      </div>
      <div className="b-page">
        {SITES.map((s, i) => (
          <img
            key={s.shot}
            className="b-cycle"
            style={{ "--i": i } as React.CSSProperties}
            src={`/shots/${s.shot}-desktop.webp`}
            alt=""
            width={1600}
            height={1000}
            decoding="async"
            draggable={false}
          />
        ))}
      </div>
    </div>
  );
}

/* ───────── Story ───────── */

export function Story() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    gsap.registerPlugin(ScrollTrigger);

    const q = gsap.utils.selector(root);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {}, root);

    /* Headline intro: pixel icons pop in, dissolve, letters rise in their place. */
    ctx.add(() => {
      const chars = q(".hl-text .ch");
      const icons = q(".hl-icons svg");
      const px = q(".hl-icons .px");
      const tiles = q(".hl-icons .tile");
      const rest = q(".st-sub, .st-actions");
      if (reduce) {
        gsap.set(chars, { opacity: 1 });
        gsap.set(q(".hl-icons"), { display: "none" });
        return;
      }
      gsap
        .timeline({ delay: 0.15 })
        .from(icons, { scale: 0, rotation: -12, duration: 0.55, ease: "back.out(2.2)", stagger: 0.06 })
        .to(px, { scale: 0, opacity: 0, duration: 0.3, ease: "power2.in", stagger: { each: 0.0024, from: "random" } }, "+=0.35")
        .to(tiles, { opacity: 0, duration: 0.4, stagger: 0.04 }, "<0.25")
        .fromTo(
          chars,
          { opacity: 0, yPercent: 60, rotationX: -70 },
          { opacity: 1, yPercent: 0, rotationX: 0, duration: 0.8, ease: "expo.out", stagger: 0.035 },
          "<",
        )
        .set(q(".hl-icons"), { display: "none" })
        .from(rest, { opacity: 0, y: 18, duration: 0.7, ease: "power3.out", stagger: 0.08 }, "-=0.6");
    });

    const mm = gsap.matchMedia(root);
    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      root.classList.add("is-motion");
      const stage = q(".stage")[0];
      const slots = q(".slot");
      const cards = q(".card");
      const deck = q(".deck")[0];
      const chip = q(".chip")[0];
      const n = slots.length;
      const vw = () => window.innerWidth;
      const vh = () => window.innerHeight;
      const rand = (i: number, s: number) => {
        const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453;
        return x - Math.floor(x);
      };

      // Fan: cards on an arc whose pivot sits below the fold.
      const fanA = (i: number) => -33 + (66 / (n - 1)) * i;
      const R = () => vh() * 0.95;
      const fanX = (i: number) => Math.sin((fanA(i) * Math.PI) / 180) * R();
      const fanY = (i: number) => vh() * 0.36 + R() * (1 - Math.cos((fanA(i) * Math.PI) / 180));
      // Wheel
      const wR = () => Math.min(vw(), vh()) * 0.36;
      const wA = (i: number) => (360 / n) * i;

      gsap.set(slots, { x: fanX, y: fanY, rotation: fanA });
      gsap.set(q(".wheel-text, .from-line"), { autoAlpha: 0 });
      gsap.set(q(".panel-copy"), { autoAlpha: 0, y: 30 });
      gsap.set(q(".blackout"), { autoAlpha: 0 });

      const chipInset = () => {
        const w = chip.offsetWidth / 2;
        const h = chip.offsetHeight / 2;
        return `inset(calc(50% - ${h}px) calc(50% - ${w}px) calc(50% - ${h}px) calc(50% - ${w}px) round ${h}px)`;
      };
      gsap.set(q(".panel"), { clipPath: chipInset, autoAlpha: 0 });

      // Deal the fan in from below on load.
      gsap.from(cards, { yPercent: 140, rotation: 0, opacity: 0, duration: 1.1, ease: "expo.out", stagger: { each: 0.05, from: "center" }, delay: 0.9 });

      // Per-card inertia: each card trails the scroll by a slightly different amount.
      const inertia = cards.map((el, i) => gsap.quickTo(el, "y", { duration: 0.45 + (i % 4) * 0.14, ease: "power3.out" }));
      const settle = () => inertia.forEach((fn) => fn(0));
      ScrollTrigger.addEventListener("scrollEnd", settle);

      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: stage,
          start: "top top",
          end: () => `+=${vh() * 7}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const off = gsap.utils.clamp(-70, 70, -self.getVelocity() / 30);
            inertia.forEach((fn) => fn(off));
          },
        },
      });

      tl.addLabel("scatter", 0)
        .to(q(".st-head"), { yPercent: -40, autoAlpha: 0, duration: 0.8 }, "scatter")
        .to(
          slots,
          {
            x: (i) => (rand(i, 1) - 0.5) * vw() * 0.86,
            y: (i) => (rand(i, 2) - 0.5) * vh() * 0.7,
            rotation: (i) => (rand(i, 3) - 0.5) * 50,
            duration: 1,
            stagger: 0.025,
          },
          "scatter",
        )
        .addLabel("pile", 1.4)
        .to(
          slots,
          { x: (i) => (i - n / 2) * 3, y: (i) => (n / 2 - i) * 2.2, rotation: (i) => (rand(i, 4) - 0.5) * 14, duration: 1, stagger: 0.02 },
          "pile",
        )
        .addLabel("wheel", 2.6)
        .to(
          slots,
          {
            x: (i) => Math.sin((wA(i) * Math.PI) / 180) * wR(),
            y: (i) => -Math.cos((wA(i) * Math.PI) / 180) * wR(),
            rotation: (i) => wA(i),
            scale: n > 8 ? 0.62 : 0.85,
            duration: 1.1,
            stagger: 0.02,
          },
          "wheel",
        )
        .to(deck, { rotation: 100, duration: 2.2, ease: "none" }, "wheel")
        .to(q(".wheel-text"), { autoAlpha: 1, duration: 0.5 }, "wheel+=0.7")
        .addLabel("collapse", 4.2)
        .to(q(".wheel-text"), { autoAlpha: 0, duration: 0.4 }, "collapse-=0.2")
        .to(slots, { x: 0, y: 0, scale: 0.1, autoAlpha: 0, duration: 0.8, stagger: 0.015, ease: "power3.in" }, "collapse")
        .fromTo(q(".from-line"), { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 0.6 }, "collapse+=0.5")
        .addLabel("panel", 5.4)
        .set(q(".panel"), { autoAlpha: 1 }, "panel")
        .to(q(".panel"), { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1.2, ease: "power3.inOut" }, "panel")
        .to(q(".from-line"), { autoAlpha: 0, scale: 1.15, duration: 0.5 }, "panel+=0.2")
        .fromTo(q(".browser"), { rotationY: -32, rotationX: 10, y: 60, scale: 0.86 }, { rotationY: 14, rotationX: -4, y: -10, scale: 1, duration: 2.2, ease: "none" }, "panel")
        .to(q(".panel-copy"), { autoAlpha: 1, y: 0, duration: 0.6 }, "panel+=0.8")
        .addLabel("zoom", 7.4)
        .to(q(".panel-copy"), { autoAlpha: 0, y: -30, duration: 0.4 }, "zoom")
        .to(q(".browser"), { scale: 9, rotationY: 0, rotationX: 0, duration: 1.2, ease: "power3.in" }, "zoom")
        .to(q(".blackout"), { autoAlpha: 1, duration: 0.5 }, "zoom+=0.7");

      /* Manifesto: one huge line slides sideways, stickers pop as they arrive. */
      const track = q(".mani-track")[0];
      const slide = gsap.to(track, {
        x: () => -(track.scrollWidth - vw()),
        ease: "none",
        scrollTrigger: {
          trigger: q(".manifesto")[0],
          start: "top top",
          end: () => `+=${track.scrollWidth - vw()}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });
      q(".sticker").forEach((el) => {
        gsap.from(el, {
          scale: 0,
          rotation: -24,
          duration: 0.6,
          ease: "back.out(2.4)",
          scrollTrigger: { trigger: el, containerAnimation: slide, start: "left 88%", toggleActions: "play none none reverse" },
        });
      });

      return () => {
        ScrollTrigger.removeEventListener("scrollEnd", settle);
        root.classList.remove("is-motion");
      };
    });

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  return (
    <div ref={rootRef} className="story-root" id="top">
      <section className="story" aria-labelledby="hl">
        <div className="stage">
          <header className="st-head">
            <h1 className="hl" id="hl" aria-label={HEADLINE}>
              <span className="hl-text" aria-hidden="true">
                {[...HEADLINE].map((ch, i) => (
                  <span key={i} className="ch">
                    {ch}
                  </span>
                ))}
              </span>
              <span className="hl-icons" aria-hidden="true">
                {ICONS.map((rows, i) => (
                  <PixelIcon key={i} rows={rows} tint={ICON_TINTS[i]} />
                ))}
              </span>
            </h1>
            <p className="st-sub">
              Ready-made website templates you download as a ZIP. Open the live demo, buy once through Paddle and keep every
              file.
            </p>
            <div className="st-actions">
              <a className="btn btn-primary" href="#templates">
                Browse templates
                <ArrowDown className="i-down" aria-hidden="true" />
              </a>
              <a className="btn btn-secondary" href="#pricing">
                See pricing
              </a>
            </div>
            {/* Phones only: the three templates on tilted phones (real screenshots) */}
            <div className="m-trio" aria-hidden="true">
              {["portfolio", "agency", "saas"].map((t) => (
                <figure key={t} className={`m-ph m-ph-${t}`}>
                  <img src={`/shots/${t}-dark-phone.webp`} alt="" width={1040} height={2133} decoding="async" />
                </figure>
              ))}
            </div>
            <ul className="m-facts" role="list">
              <li>3 templates</li>
              <li>Light and dark</li>
              <li>Yours to keep</li>
            </ul>
          </header>

          <div className="deck" role="list" aria-label="What uniDev builds">
            {CARDS.map((card) => (
              <div className="slot" role="listitem" key={`${card.title}-${card.sub}`}>
                <article className="card" style={{ "--c": card.c } as React.CSSProperties}>
                  <CardUI card={card} />
                  <div className="card-meta">
                    <b>{card.title}</b>
                    <span>{card.sub}</span>
                  </div>
                </article>
              </div>
            ))}
          </div>

          <div className="wheel-text">
            <h2>Pick a starting point.</h2>
            <p>Three finished websites, each with a light and a dark theme. All yours to change.</p>
          </div>

          <p className="from-line">
            <span>From a ZIP file</span>
            <span className="chip" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>to launch day.</span>
          </p>

          <div className="panel">
            <div className="panel-copy">
              <h2>Your site is finished before you start.</h2>
              <p>Upload the files to any host, swap in your logo and copy, and go live. No builder to learn, no monthly rent.</p>
            </div>
            <div className="browser-wrap">
              <Browser />
            </div>
          </div>
          <div className="blackout" aria-hidden="true" />
        </div>
      </section>

      <section className="manifesto" aria-label="Why buy from uniDev">
        <div className="mani-stage">
          <p className="mani-track">
            <span className="w">Buy it once.</span>
            <span className="w">Own every file.</span>
            <span className="w">Launch this week.</span>
            {STICKERS.map(({ label, Icon, c, left, top, r }) => (
              <span
                key={label}
                className="sticker"
                style={{ "--c": c, left, top, "--r": `${r}deg` } as React.CSSProperties}
              >
                <Icon aria-hidden="true" />
                {label}
              </span>
            ))}
          </p>
        </div>
      </section>
    </div>
  );
}
