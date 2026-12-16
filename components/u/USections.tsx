"use client";

import Link from "next/link";
import { Fragment, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AgentIcon, type AgentId } from "../market/AgentIcons";
import { REF_APPS } from "../studio-app/launch";
import { Shape, type ShapeName } from "./Shape";
import { FlairButton } from "./FlairButton";
import { safeHref, stickers, plainText, withDefaults, type Section } from "../home/doc";
import { ek, lines } from "../home/edit";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const motionOk = "(prefers-reduced-motion: no-preference)";

/* ---------- 1. A paragraph that inks itself in, word by word, as you scroll ---------- */

export function UReveal({ s }: { s: Section }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add(motionOk, () => {
        const q = gsap.utils.selector(root);
        const tl = gsap.timeline({ scrollTrigger: { trigger: q(".u-story"), start: "top 78%", end: "bottom 45%", scrub: 1 } });
        tl.fromTo(q(".u-w"), { color: "#d6d1c8" }, { color: "var(--u-ink)", stagger: 0.1, ease: "none" }, 0);
        q(".u-sticker").forEach((s) => {
          tl.fromTo(s.querySelector(".u-sticker-bg"), { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: "none" }, tl.duration() * (Number(s.dataset.at) || 0));
        });
        gsap.to(q(".u-reveal-shape"), { rotation: 270, y: -80, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 1.2 } });
      });
    },
    { scope: root },
  );

  const story = stickers(s.props.story ?? "");
  let count = 0;
  const total = story.reduce((n, p) => n + (p.t === "w" ? p.text.split(/\s+/).filter(Boolean).length : 1), 0) || 1;
  return (
    <section ref={root} className="u-section relative" aria-labelledby="u-why" {...ek(s)}>
      <div className="u-wrap relative">
        <h2 id="u-why" className="sr-only">{s.props.title}</h2>
        <p className="u-story" {...ek(s, "story", "text")}>
          {story.map((p, i) => {
            if (p.t === "w")
              return (
                <Fragment key={i}>
                  {p.text.split(/(\s+)/).map((w, j) => (w.trim() ? <span key={j} className="u-w">{w}</span> : w))}
                </Fragment>
              );
            const at = count++ / total;
            return (
              <span key={i} className={`u-sticker u-sticker-${p.tone}`} data-at={at}>
                <span className="u-sticker-bg" aria-hidden="true" />
                <span className="u-w relative">{p.text}</span>
              </span>
            );
          })}
        </p>
        <Shape shape="star" className="u-reveal-shape" />
      </div>
    </section>
  );
}

/* ---------- 2. One sentence that runs sideways while the section is pinned, stickers flying in ---------- */

type Bit = { t: "w"; text: string } | { t: "s"; text: string; tone: "amber" | "ink" | "line"; tilt: number } | { t: "p"; shape: ShapeName };
const SHAPES: ShapeName[] = ["cursor", "phone", "bolt", "heart", "star", "flower", "squiggle"];
const TILTS = [-4, 3, -3, 4];

/** One piece per line: words, a [tone:sticker] or a (shape). */
function parseBits(list: string): Bit[] {
  let n = 0;
  return list.split("\n").map((l) => l.trim()).filter(Boolean).map((l): Bit => {
    const shape = /^\(([a-z]+)\)$/.exec(l)?.[1] as ShapeName | undefined;
    if (shape && SHAPES.includes(shape)) return { t: "p", shape };
    const st = stickers(l);
    if (st.length === 1 && st[0].t === "s") return { t: "s", text: st[0].text, tone: st[0].tone, tilt: TILTS[n++ % TILTS.length] };
    return { t: "w", text: plainText(l) };
  });
}

const LOOP_POSES = ["/studio/loop/loop-sit.webp", "/studio/loop/loop-point.webp", "/studio/loop/loop-phone.webp", "/studio/loop/loop-jump.webp"];

export function USentence({ s }: { s: Section }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add(motionOk, () => {
        const q = gsap.utils.selector(root);
        const track = q(".u-track")[0] as HTMLElement;
        const run = gsap.to(track, {
          x: () => -(track.scrollWidth - window.innerWidth),
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: () => `+=${track.scrollWidth * 0.9}`,
            scrub: 1,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });
        q(".u-sticker-fly").forEach((s) => {
          gsap.fromTo(
            s,
            { scale: 0.3, rotation: Number(s.dataset.tilt) * 6, autoAlpha: 0, yPercent: 60 },
            {
              scale: 1, rotation: Number(s.dataset.tilt), autoAlpha: 1, yPercent: 0, ease: "back.out(2)", duration: 0.7,
              scrollTrigger: { trigger: s, containerAnimation: run, start: "left 85%", toggleActions: "play none none reverse" },
            },
          );
        });
        q(".u-track-shape").forEach((s) => {
          gsap.fromTo(s, { rotation: -120, scale: 0.4 }, { rotation: 0, scale: 1, ease: "none", scrollTrigger: { trigger: s, containerAnimation: run, start: "left right", end: "center center", scrub: true } });
        });
        // LOOP rides along the ribbon (LoopRibbonActor, with Gemini): perched, pointing, on the phone, then a jump
        // with a full spin at the end. The pose changes only when the stage changes, not on every frame.
        const loop = q(".u-runner")[0] as HTMLImageElement | undefined;
        if (loop) {
          const maxX = () => Math.max(200, window.innerWidth - 180);
          let pose = "";
          const setPose = (p: number) => {
            const next = p < 0.22 ? LOOP_POSES[0] : p < 0.48 ? LOOP_POSES[1] : p < 0.78 ? LOOP_POSES[2] : LOOP_POSES[3];
            if (next !== pose) { pose = next; loop.src = next; }
          };
          gsap.timeline({
            scrollTrigger: {
              trigger: root.current, start: "top top", end: () => `+=${track.scrollWidth * 0.9}`, scrub: 0.75, invalidateOnRefresh: true,
              onUpdate: (self) => setPose(self.progress),
              onRefresh: (self) => setPose(self.progress),
            },
          })
            .fromTo(loop, { x: 0, y: 0, rotation: 0, scale: 1 }, { x: () => maxX() * 0.76, ease: "none", duration: 0.78 }, 0)
            .to(loop, { x: () => maxX(), y: -92, rotation: 360, scale: 1.22, ease: "power2.out", duration: 0.22 }, 0.78);
        }
      });
    },
    { scope: root },
  );

  const bits = parseBits(s.props.bits ?? "");
  return (
    <section ref={root} className="u-sentence" aria-label="How it works" {...ek(s)}>
      <p className="sr-only">{bits.map((b) => (b.t === "p" ? "" : b.text)).filter(Boolean).join(" ")}</p>
      <div className="u-track u-display" aria-hidden="true" {...ek(s, "bits", "text")}>
        {bits.map((b, i) =>
          b.t === "w" ? (
            <span key={i} className="u-track-word">{b.text}</span>
          ) : b.t === "s" ? (
            <span key={i} className={`u-sticker-fly u-tone-${b.tone}`} data-tilt={b.tilt} style={{ rotate: `${b.tilt}deg` }}>{b.text}</span>
          ) : (
            <Shape key={i} shape={b.shape} className="u-track-shape" />
          ),
        )}
      </div>
      <img src={LOOP_POSES[0]} alt="" width={80} height={80} className="u-runner u-pixel" aria-hidden="true" />
    </section>
  );
}

/* ---------- 3. What you get: four tools, each with a pixel shape that turns as you scroll ---------- */

const TOOL_SHAPES: ShapeName[] = ["phone", "cursor", "bolt", "heart"];

export function UTools({ s }: { s: Section }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add(motionOk, () => {
        const q = gsap.utils.selector(root);
        q(".u-tool").forEach((row) => {
          const shape = row.querySelector(".u-tool-shape");
          gsap.fromTo(shape, { rotation: -180, scale: 0.5 }, { rotation: 0, scale: 1, ease: "none", scrollTrigger: { trigger: row, start: "top bottom", end: "center center", scrub: 1 } });
          gsap.fromTo(row.querySelectorAll(".u-tool-in"), { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08, ease: "power4.out", scrollTrigger: { trigger: row, start: "top 78%", once: true } });
        });
      });
    },
    { scope: root },
  );
  const p = s.props;
  return (
    <section ref={root} className="u-section" aria-labelledby="u-tools" {...ek(s)}>
      <div className="u-wrap">
        <h2 id="u-tools" className="sr-only">{p.title}</h2>
        {[1, 2, 3, 4].map((n, i) => (
          <article key={n} className="u-tool">
            <div className="u-tool-art"><Shape shape={TOOL_SHAPES[i]} className="u-tool-shape" /></div>
            <div>
              <p className="u-tool-name u-tool-in" {...ek(s, `t${n}Name`, "text")}>{p[`t${n}Name`]}</p>
              <h3 className="u-tool-title u-display u-tool-in" {...ek(s, `t${n}Title`, "text")}>{p[`t${n}Title`]}</h3>
              <p className="u-tool-body u-tool-in" {...ek(s, `t${n}Body`, "text")}>{lines(p[`t${n}Body`])}</p>
              <span className="u-tool-in inline-block" {...ek(s, `t${n}Cta`, "text")}><FlairButton href={safeHref(p[`t${n}Href`])} variant="outline">{p[`t${n}Cta`]}</FlairButton></span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ---------- 4. The agents it works with, on a slow marquee ---------- */

const AGENTS: { id: AgentId; name: string }[] = [
  { id: "claude", name: "Claude" },
  { id: "codex", name: "Codex" },
  { id: "opencode", name: "OpenCode" },
  { id: "cursor", name: "Cursor" },
  { id: "gemini", name: "Gemini CLI" },
  { id: "copilot", name: "GitHub Copilot" },
];

export function ULogos({ s }: { s: Section }) {
  const row = (hidden: boolean) => (
    <ul className="u-marquee-row" aria-hidden={hidden || undefined}>
      {AGENTS.map((a) => (
        <li key={a.id} className="u-agent">
          <AgentIcon id={a.id} className="size-8" />
          <span className="u-display">{a.name}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <section className="u-section u-logos" aria-labelledby="u-agents" {...ek(s)}>
      <div className="u-wrap"><h2 id="u-agents" className="sr-only">{s.props.title}</h2></div>
      <div className="u-marquee">{row(false)}{row(true)}</div>
    </section>
  );
}

/* ---------- 5. The six app designs, side by side ---------- */

const HOOK_FIELD: Record<string, string> = { bank: "hookBank", food: "hookFood", flight: "hookFlight", kora: "hookKora", stride: "hookStride", vela: "hookVela" };

export function UShowcase({ s }: { s: Section }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add(motionOk, () => {
        const q = gsap.utils.selector(root);
        // The phones come up out of the grid one after another…
        gsap.fromTo(
          q(".u-app"),
          { autoAlpha: 0, y: 90, rotation: (i: number) => (i % 2 ? 4 : -4) },
          { autoAlpha: 1, y: 0, rotation: 0, duration: 1.1, stagger: 0.09, ease: "power4.out", scrollTrigger: { trigger: q(".u-apps")[0], start: "top 82%", once: true } },
        );
        // …then the columns drift at different speeds as the page scrolls (no pin, no sideways scroll).
        q(".u-apps-col").forEach((col, i) => {
          const speed = [-6, 10, -14][i % 3];
          gsap.fromTo(col, { yPercent: -speed }, { yPercent: speed, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 1 } });
        });
        // Hover: the phone tilts toward the cursor (quickTo, one tween per axis, reused on every move).
        const offs: (() => void)[] = [];
        (q(".u-app-shot") as HTMLElement[]).forEach((shot) => {
          gsap.set(shot, { transformPerspective: 900 });
          const rx = gsap.quickTo(shot, "rotationX", { duration: 0.5, ease: "power3.out" });
          const ry = gsap.quickTo(shot, "rotationY", { duration: 0.5, ease: "power3.out" });
          const move = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") return;
            const r = shot.getBoundingClientRect();
            ry(((e.clientX - r.left) / r.width - 0.5) * 14);
            rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
          };
          const leave = () => { rx(0); ry(0); };
          shot.addEventListener("pointermove", move);
          shot.addEventListener("pointerleave", leave);
          offs.push(() => { shot.removeEventListener("pointermove", move); shot.removeEventListener("pointerleave", leave); });
        });
        return () => offs.forEach((off) => off());
      });
    },
    { scope: root },
  );
  // Three columns of two phones; on phones the grid becomes two columns (CSS), still no sideways scroll.
  const cols = [0, 1, 2].map((c) => REF_APPS.filter((_, i) => i % 3 === c));
  return (
    <section ref={root} className="u-section u-apps-sec" aria-labelledby="u-apps" {...ek(s)}>
      <div className="u-wrap">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="u-apps" className="u-h2 u-display" {...ek(s, "title", "text")}>{lines(s.props.title)}</h2>
          <span {...ek(s, "cta", "text")}><FlairButton href={safeHref(s.props.ctaHref)} variant="outline" burst={false}>{s.props.cta}</FlairButton></span>
        </div>
        <div className="u-apps">
          {cols.map((col, c) => (
            <ul key={c} className="u-apps-col">
              {col.map((a) => (
                <li key={a.id} className="u-app">
                  <Link href={`/apps/${a.id}/index.html`} className="block">
                    <span className="u-app-shot">
                      <img src={`/previews/${a.slug}/cover.webp`} alt={`${a.name}, ${a.kind.toLowerCase()} design`} width={1170} height={2532} loading="lazy" />
                    </span>
                    <span className="u-app-kind">{a.kind}</span>
                    <span className="u-app-name u-display">{a.name}</span>
                    <span className="u-app-hook" {...ek(s, HOOK_FIELD[a.id], "text")}>{s.props[HOOK_FIELD[a.id]]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- 6. Footer: the page's one black block ---------- */

/** On the home page the words come from the document; other pages use the defaults and their own start link. */
export function UFooter({ s: given, start }: { s?: Section; start?: string }) {
  const s = given ?? withDefaults({ id: "ufooter", type: "ufooter", props: {} });
  const p = start ? { ...s.props, ctaHref: start } : s.props;
  return (
    <footer className="u-footer" {...ek(s)}>
      <div className="u-wrap">
        <div className="u-foot-top">
          <p className="u-foot-line u-display"><span {...ek(s, "line", "text")}>{p.line}</span> <span className="u-foot-amber" {...ek(s, "amber", "text")}>{p.amber}</span></p>
          <span {...ek(s, "cta", "text")}><FlairButton href={safeHref(p.ctaHref)} variant="amber">{p.cta}</FlairButton></span>
        </div>
        <nav aria-label="Footer" className="u-foot-cols">
          <div><p>Make</p><Link href="/studio/new">Studio</Link><Link href="/claude">MCP for your AI</Link><Link href="/library">Mobile library</Link></div>
          <div><p>Buy</p><Link href="/designs">App designs</Link><Link href="/pro">uniDev Pro</Link><Link href="/license">License</Link></div>
          <div><p>Account</p><Link href="/login">Sign in</Link><Link href="/register">Create an account</Link><Link href="/account">My account</Link></div>
          <div><p>Legal</p><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/refunds">Refunds</Link></div>
        </nav>
        <div className="u-foot-mark" aria-hidden="true">
          <span className="u-display">uniDev</span>
          <img src="/studio/loop/loop-hang-sleep.webp" alt="" width={83} height={83} className="u-pixel" />
        </div>
        <p className="u-foot-small" {...ek(s, "small", "text")}>{p.small}</p>
      </div>
    </footer>
  );
}
