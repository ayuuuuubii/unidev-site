"use client";

/**
 * The app the customer gets, shown inside the phone of the scenario section: a "Try the look" runway. Full-body looks
 * stand in a diagonal line; every 5 s the front model walks out past the camera and the next one steps forward. Below,
 * a docked panel lists the pieces of the look with a size sheet, a bag counter and "Add full look". Visitors can swipe
 * the models, tap the front one to see numbered pins on the pieces, open sizes and fill the bag.
 * Every control answers the touch: buttons press and spring back, a plus turns into a check while the piece flies into
 * the bag, the price rolls like a counter when the look changes, size chips share one sliding marker, and a pin opens a
 * small card from where it sits. Images are the demo brand's own (public/home/runway); the bag is local state only.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const IMG = "/home/runway";
const W = 280; // phone screen width in px
const SPEED = 5000;

type Piece = { id: string; name: string; type: string; price: number; sizes: string[] };
const P: Record<string, Piece> = {
  p1: { id: "p1", name: "Check wool jacket", type: "Outerwear", price: 279, sizes: ["XS", "S", "M", "L", "XL"] },
  p2: { id: "p2", name: "Camel wrap coat", type: "Outerwear", price: 299, sizes: ["S", "M", "L", "XL"] },
  p3: { id: "p3", name: "Leather trench", type: "Outerwear", price: 349, sizes: ["XS", "S", "M", "L"] },
  p4: { id: "p4", name: "Double-breasted overcoat", type: "Outerwear", price: 329, sizes: ["S", "M", "L", "XL"] },
  p5: { id: "p5", name: "Bouclé jacket", type: "Outerwear", price: 249, sizes: ["XS", "S", "M", "L"] },
  p6: { id: "p6", name: "Quilted field jacket", type: "Outerwear", price: 189, sizes: ["S", "M", "L", "XL"] },
  p7: { id: "p7", name: "Straw tote", type: "Bags", price: 89, sizes: [] },
  p8: { id: "p8", name: "Leather midi skirt", type: "Skirts", price: 159, sizes: ["XS", "S", "M", "L"] },
  p9: { id: "p9", name: "Knee boots", type: "Shoes", price: 149, sizes: ["36", "37", "38", "39", "40", "41"] },
  p10: { id: "p10", name: "Pleated wide trousers", type: "Trousers", price: 119, sizes: ["XS", "S", "M", "L"] },
};

// Pins are % of the model frame (398×900, feet on the bottom edge).
type Look = { m: string; name: string; pieces: { id: string; x: number; y: number }[] };
const LOOKS: Look[] = [
  { m: "m1", name: "The City Edit", pieces: [{ id: "p1", x: 46, y: 30 }, { id: "p8", x: 52, y: 55 }, { id: "p9", x: 42, y: 86 }] },
  { m: "m2", name: "Camel Hour", pieces: [{ id: "p2", x: 36, y: 38 }, { id: "p10", x: 52, y: 74 }] },
  { m: "m3", name: "Chocolate Trench", pieces: [{ id: "p3", x: 54, y: 34 }, { id: "p7", x: 24, y: 63 }, { id: "p9", x: 58, y: 88 }] },
  { m: "m4", name: "Night Tailoring", pieces: [{ id: "p4", x: 56, y: 38 }] },
  { m: "m5", name: "Bouclé Morning", pieces: [{ id: "p5", x: 56, y: 28 }, { id: "p10", x: 46, y: 66 }] },
  { m: "m6", name: "Field Weekend", pieces: [{ id: "p6", x: 56, y: 33 }] },
];
const N = LOOKS.length;
const eur = (n: number) => `€${n % 1 ? n.toFixed(2) : n}`;
const bundle = (l: Look) => l.pieces.reduce((t, q) => t + P[q.id].price, 0);

/** Where a model stands for its place k in the line (0 = front). k = N-1 is the one that just walked out. */
function pose(k: number) {
  if (k === N - 1) return { x: W * (0.3 - 0.55 * 1.2), b: 22 - 26, s: 1.17, o: 0, blur: 4, z: 1100 };
  const x = W * (0.3 + 0.32 * k);
  const o = k <= 2 ? 1 - 0.13 * k : 0;
  return { x, b: 22 + 22 * k, s: Math.pow(0.76, k), o, blur: Math.min(0.9 * k, 3.2), z: 1000 - 10 * k };
}

const CSS = `
.rw-m{position:absolute;left:0;bottom:0;transform-origin:50% 100%;will-change:transform,opacity;
  transition:transform .95s cubic-bezier(.16,1,.3,1),opacity .7s ease,filter .8s ease}
.rw-m img{display:block;height:var(--mh);width:auto;pointer-events:none;user-select:none}
.rw-m .sh{position:absolute;left:50%;bottom:0;width:80%;height:16px;transform:translate(-50%,45%);filter:blur(2px);
  background:radial-gradient(closest-side,rgb(20 16 12/.28),rgb(20 16 12/.1) 55%,rgb(20 16 12/0))}
.rw-sweep{position:absolute;inset:0;pointer-events:none;overflow:hidden;mix-blend-mode:soft-light;z-index:1200}
.rw-sweep:before{content:"";position:absolute;top:-20%;bottom:-20%;width:42%;opacity:0;transform:translateX(-130%) skewX(-12deg);
  background:linear-gradient(100deg,transparent,rgb(255 255 255/.3) 42%,rgb(255 255 255/.6) 50%,rgb(255 255 255/.3) 58%,transparent)}
.rw-sweep.go:before{animation:rw-sweep 1.5s cubic-bezier(.65,0,.35,1)}
.rw-tick{transition:flex-basis .8s cubic-bezier(.2,1.25,.3,1)}
.rw-fill{transform-origin:left;transform:scaleX(0)}
.rw-tick.past .rw-fill{transform:scaleX(1);opacity:.35}
.rw-tick.cur .rw-fill{transform:scaleX(1)}
.rw-tick.cur.run .rw-fill{transform:scaleX(0);animation:rw-fill ${SPEED}ms linear forwards}
.rw-card{animation:rw-card .9s cubic-bezier(.16,1,.3,1) backwards}
.rw-body{transform-origin:50% 0;transition:transform .6s cubic-bezier(.32,.72,0,1),filter .6s ease}
.rw-body.dim{transform:scale(.97)}
.rw-press{transition:transform .35s cubic-bezier(.2,1.6,.4,1),background-color .25s ease,color .25s ease,border-color .25s ease}
.rw-press:active:not(:disabled){transform:scale(.95);transition-duration:.1s}
.rw-pin{animation:rw-pin .9s cubic-bezier(.34,1.56,.64,1) backwards}
.rw-pin:after{content:"";position:absolute;inset:-5px;border-radius:50%;border:1px solid rgb(255 255 255/.85);animation:rw-ring 2.6s cubic-bezier(.2,.6,.3,1) infinite}
.rw-pin.on{background:#151413;color:#fff}
.rw-pcard{animation:rw-pcard .45s cubic-bezier(.2,1.3,.4,1) backwards}
.rw-sheet{transform:translateY(105%);transition:transform .6s cubic-bezier(.32,.72,0,1)}
.rw-sheet.open{transform:none}
.rw-plus,.rw-check{position:absolute;inset:0;margin:auto;transition:transform .5s cubic-bezier(.2,1.6,.4,1),opacity .25s ease}
.rw-check path{stroke-dasharray:22;stroke-dashoffset:22;transition:stroke-dashoffset .35s ease .12s}
.rw-add.done .rw-plus{transform:rotate(90deg) scale(.4);opacity:0}
.rw-add:not(.done) .rw-check{opacity:0;transform:scale(.6)}
.rw-add.done .rw-check path{stroke-dashoffset:0}
.rw-odo{transition:transform .7s cubic-bezier(.16,1,.3,1)}
.rw-cta-fill{transform:scaleX(0);transform-origin:left;transition:transform .7s cubic-bezier(.65,0,.35,1)}
.rw-cta.done .rw-cta-fill{transform:scaleX(1)}
.rw-chip-mark{transition:transform .45s cubic-bezier(.2,1.25,.3,1),width .45s cubic-bezier(.2,1.25,.3,1),opacity .2s}
.rw-bump{animation:rw-pop .5s cubic-bezier(.2,1.6,.4,1)}
@keyframes rw-sweep{0%{transform:translateX(-130%) skewX(-12deg);opacity:0}18%{opacity:1}100%{transform:translateX(330%) skewX(-12deg);opacity:0}}
@keyframes rw-fill{to{transform:scaleX(1)}}
@keyframes rw-card{from{opacity:0;transform:translateY(10px)}}
@keyframes rw-pin{from{opacity:0;transform:scale(0)}}
@keyframes rw-pcard{from{opacity:0;transform:scale(.4)}}
@keyframes rw-ring{0%{transform:scale(.8);opacity:.9}100%{transform:scale(1.7);opacity:0}}
@keyframes rw-pop{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.rw *{animation:none!important;transition:none!important}}
`;

const Bag = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 26" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d="M4 8h16l1 16H3L4 8zM8 8V6a4 4 0 0 1 8 0v2" />
  </svg>
);

/** A price whose digits roll to the new value, like a counter. Columns are keyed from the right so they stay put. */
function Odo({ value }: { value: string }) {
  const chars = value.split("");
  return (
    <span className="inline-flex tabular-nums" aria-label={value}>
      {chars.map((c, i) => {
        const k = chars.length - i;
        if (!/\d/.test(c)) return <span key={`s${k}`} aria-hidden="true">{c}</span>;
        return (
          <span key={`d${k}`} className="relative inline-block h-[1.25em] w-[0.6em] overflow-hidden" aria-hidden="true">
            <span className="rw-odo absolute inset-x-0 top-0 flex flex-col items-center" style={{ transform: `translateY(-${Number(c) * 1.25}em)`, transitionDelay: `${(chars.length - i) * 25}ms` }}>
              {Array.from({ length: 10 }, (_, d) => <span key={d} className="h-[1.25em] leading-[1.25em]">{d}</span>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}

type Fly = { k: number; src: string; x: number; y: number; w: number; h: number; tx: number; ty: number; delay: number };

export function Runway({ brand, active }: { brand: string; active: boolean }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [zoom, setZoom] = useState(false);
  const [pin, setPin] = useState<string | null>(null);
  const [sheet, setSheet] = useState<string | null>(null);
  const [size, setSize] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [flies, setFlies] = useState<Fly[]>([]);
  const [bump, setBump] = useState(0);
  const [note, setNote] = useState("");
  const [sweep, setSweep] = useState(0);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [mark, setMark] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const bagRef = useRef<HTMLSpanElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const flyKey = useRef(0);
  const drag = useRef<{ x: number; y: number; on: boolean } | null>(null);
  const look = LOOKS[index];

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const go = useCallback((d: number) => {
    setIndex((i) => (i + d + N) % N);
    setZoom(false);
    setPin(null);
    setSheet(null);
    setSweep((n) => n + 1);
  }, []);

  // Autoplay: one look every SPEED ms while the phone is on screen and nobody is using it.
  useEffect(() => {
    if (!active || !playing || !visible || reduced || zoom || sheet) return;
    const t = window.setTimeout(() => go(1), SPEED);
    return () => clearTimeout(t);
  }, [active, playing, visible, reduced, zoom, sheet, index, go]);

  // One ink marker slides under the chosen size chip.
  const sheetPiece = sheet ? P[sheet] : null;
  const chosen = sheet ? size[sheet] : undefined;
  useLayoutEffect(() => {
    const box = chipsRef.current;
    const el = box?.querySelector<HTMLElement>(`[data-size="${chosen ?? ""}"]`);
    setMark(el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null);
  }, [sheet, chosen]);

  const engage = () => setPlaying(false);

  /** Send a packshot from where it is on screen into the bag icon. */
  const flyFrom = (ids: string[], from?: HTMLElement | null) => {
    const r = root.current, bag = bagRef.current;
    if (!r || !bag) return;
    const o = r.getBoundingClientRect(), b = bag.getBoundingClientRect();
    const next = ids.flatMap((id, n) => {
      const el = from ?? r.querySelector<HTMLElement>(`li [data-thumb="${id}"]`);
      if (!el) return [];
      const e = el.getBoundingClientRect();
      return [{ k: ++flyKey.current, src: `${IMG}/${id}.webp`, x: e.left - o.left, y: e.top - o.top, w: e.width, h: e.height,
        tx: b.left - o.left + b.width / 2 - (e.left - o.left + e.width / 2), ty: b.top - o.top + b.height / 2 - (e.top - o.top + e.height / 2), delay: n * 110 }];
    });
    if (!next.length || reduced) { setBump((n) => n + 1); return; }
    setFlies((f) => [...f, ...next]);
  };
  const landed = (k: number) => {
    setFlies((f) => f.filter((x) => x.k !== k));
    setBump((n) => n + 1);
  };

  const addOne = (id: string, from?: HTMLElement | null) => {
    flyFrom([id], from);
    setAdded((s) => new Set(s).add(id));
    setSheet(null);
    setPin(null);
    setNote(`${P[id].name} added to your bag`);
  };
  const ask = (id: string, from?: HTMLElement | null) => {
    engage();
    if (P[id].sizes.length && !size[id]) setSheet(id);
    else addOne(id, from);
  };
  const addAll = () => {
    engage();
    const left = look.pieces.map((q) => q.id).filter((id) => !added.has(id));
    const need = left.filter((id) => P[id].sizes.length && !size[id]);
    if (need.length) { setSheet(need[0]); return; }
    flyFrom(left);
    setAdded((s) => { const n = new Set(s); left.forEach((id) => n.add(id)); return n; });
    setNote(left.length > 1 ? "Full look added to your bag" : "Piece added to your bag");
  };
  const complete = look.pieces.every((q) => added.has(q.id));
  const multi = look.pieces.length > 1;
  const total = bundle(look);
  const deal = multi ? Math.round(total * 0.9 * 100) / 100 : total;
  const saving = Math.round((total - deal) * 100) / 100;

  // Swipe on the stage: left = next look, right = previous.
  const down = (e: React.PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY, on: false }; };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (d && !d.on && Math.abs(e.clientX - d.x) > 8 && Math.abs(e.clientX - d.x) > 1.2 * Math.abs(e.clientY - d.y)) d.on = true;
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (d.on && Math.abs(dx) > 30) { engage(); go(dx < 0 ? 1 : -1); }
  };

  const mh = 256; // model height in px
  const pinPiece = pin ? look.pieces.find((q) => q.id === pin) : undefined;

  return (
    <div ref={root} className="rw absolute inset-0 overflow-hidden bg-white text-[#151413]">
      <style>{CSS}</style>
      <div className={`rw-body flex h-full flex-col ${sheet ? "dim" : ""}`}>
        {/* Status bar and app bar */}
        <div className="flex h-9 shrink-0 items-center justify-between px-6 text-[11px] font-semibold">
          <span>9:41</span>
          <span className="h-[18px] w-[72px] rounded-full bg-[#141414]" />
          <span className="flex gap-1"><span className="h-2 w-3 rounded-sm bg-[#151413]" /><span className="h-2 w-4 rounded-sm border border-[#151413]" /></span>
        </div>
        <div className="flex h-10 shrink-0 items-center justify-between border-b border-[#ececec] px-4">
          <span className="font-serif4 text-[17px] font-medium tracking-[0.22em]">{brand.toUpperCase()}</span>
          <span ref={bagRef} className="flex items-center gap-1 text-[10px]">
            <span key={`b${bump}`} className={bump ? "rw-bump" : ""}><Bag size={17} /></span>
            <span key={`c${bump}`} className={`tabular-nums ${bump ? "rw-bump" : ""}`}>{added.size}</span>
          </span>
        </div>

        <div className="flex shrink-0 items-end justify-between px-4 pt-3">
          <p className="text-[19px] leading-none tracking-[-0.02em]">Try the look.</p>
          <p className="text-[9px] uppercase tracking-[0.14em] text-[#66625c]">Look <span key={index} className="rw-card inline-block tabular-nums">{String(index + 1).padStart(2, "0")}</span> / {String(N).padStart(2, "0")}</p>
        </div>

        {/* Stage */}
        <div
          className="relative min-h-0 flex-1 cursor-grab touch-pan-y select-none overflow-hidden"
          style={{ ["--mh" as string]: `${mh}px` }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => (drag.current = null)}
          role="region"
          aria-roledescription="carousel"
          aria-label={`Looks by ${brand}. Swipe to change look.`}
        >
          {LOOKS.map((l, a) => {
            const k = (a - index + N) % N;
            const q = pose(k);
            return (
              <button
                key={l.m}
                type="button"
                tabIndex={k === 0 ? 0 : -1}
                aria-label={k === 0 ? `View look: ${l.name}` : `Look ${a + 1}: ${l.name}`}
                className="rw-m"
                style={{
                  transform: `translate3d(${q.x}px, ${-q.b}px, 0) translateX(-50%) scale(${q.s})`,
                  opacity: zoom && k === 0 ? 0 : q.o,
                  filter: q.blur > 0.05 ? `blur(${q.blur}px)` : undefined,
                  zIndex: q.z,
                  visibility: q.o < 0.01 && k !== N - 1 ? "hidden" : undefined,
                  transitionDelay: `${k * 0.04}s`,
                  pointerEvents: q.o < 0.5 ? "none" : undefined,
                }}
                onClick={() => { engage(); if (k === 0) setZoom(true); else go(k); }}
              >
                <span className="sh" />
                <img src={`${IMG}/${l.m}.webp`} alt="" width={398} height={900} draggable={false} loading={a < 2 ? "eager" : "lazy"} decoding="async" />
              </button>
            );
          })}
          <span key={sweep} className={`rw-sweep ${sweep ? "go" : ""}`} />

          {/* View look: the model larger with numbered pins; a pin opens a small card from where it sits */}
          {zoom && (
            <div className="absolute inset-0 z-[1300] bg-white" onClick={() => (pin ? setPin(null) : setZoom(false))}>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2" style={{ height: mh + 14, aspectRatio: "398/900" }}>
                <img src={`${IMG}/${look.m}.webp`} alt={look.name} className="size-full" />
                {look.pieces.map((q, n) => (
                  <button
                    key={q.id}
                    type="button"
                    aria-label={`${n + 1}: ${P[q.id].name}`}
                    aria-expanded={pin === q.id}
                    className={`rw-pin rw-press absolute -ml-3 -mt-3 flex size-6 items-center justify-center rounded-full bg-white/90 text-[10px] font-semibold shadow-[0_4px_14px_-4px_rgba(0,0,0,.35)] backdrop-blur ${pin === q.id ? "on" : ""}`}
                    style={{ left: `${q.x}%`, top: `${q.y}%`, animationDelay: `${0.3 + n * 0.11}s` }}
                    onClick={(e) => { e.stopPropagation(); setPin((p) => (p === q.id ? null : q.id)); }}
                  >
                    {n + 1}
                  </button>
                ))}
                {pinPiece && (() => {
                  const pc = P[pinPiece.id];
                  const boxW = (mh + 14) * (398 / 900);
                  const px = W / 2 - boxW / 2 + (pinPiece.x / 100) * boxW;
                  const right = pinPiece.x < 50;
                  const boxL = W / 2 - boxW / 2;
                  const py = (pinPiece.y / 100) * (mh + 14);
                  const side = right ? px + 18 <= W - 158 : px - 168 >= 8;
                  // Beside the pin when it fits, otherwise just below it.
                  const top = side ? py - 28 : Math.min(mh - 80, py + 18);
                  const left = (side ? (right ? px + 18 : px - 168) : Math.max(8, Math.min(W - 158, px - 75))) - boxL;
                  const origin = side ? (right ? "0 28px" : "100% 28px") : `${px - boxL - left}px 0`;
                  return (
                    <div
                      key={pinPiece.id}
                      className="rw-pcard absolute z-10 grid w-[150px] grid-cols-[36px_1fr] items-center gap-2 bg-white p-2 shadow-[0_14px_34px_-14px_rgba(0,0,0,.45)]"
                      style={{ top, left, transformOrigin: origin }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <img data-pin-thumb src={`${IMG}/${pc.id}.webp`} alt="" className="aspect-[4/5] w-full bg-[#f3f3f2] object-contain" />
                      <span className="min-w-0">
                        <span className="block truncate text-[10px] font-medium">{pc.name}</span>
                        <span className="text-[10px] text-[#66625c]">{eur(pc.price)}</span>
                      </span>
                      <button
                        type="button"
                        disabled={added.has(pc.id)}
                        className="rw-press col-span-2 h-7 bg-[#151413] text-[10px] font-medium text-white disabled:bg-[#4a2e1f] disabled:text-[#f6f1ea]"
                        onClick={(e) => ask(pc.id, (e.currentTarget.parentElement?.querySelector("[data-pin-thumb]") as HTMLElement) ?? null)}
                      >
                        {added.has(pc.id) ? "In your bag" : pc.sizes.length && !size[pc.id] ? "Choose size" : "Add to bag"}
                      </button>
                    </div>
                  );
                })()}
              </div>
              <p className="absolute left-4 top-2 text-[9px] uppercase tracking-[0.2em] text-[#66625c]">Look {String(index + 1).padStart(2, "0")}<span className="mt-0.5 block text-[14px] normal-case tracking-normal text-[#151413]">{look.name}</span></p>
              <button type="button" aria-label="Close" className="rw-press absolute right-3 top-2 flex size-8 items-center justify-center rounded-full border border-black/20 text-[13px]" onClick={(e) => { e.stopPropagation(); setPin(null); setZoom(false); }}>✕</button>
            </div>
          )}

          {/* Progress, 01–06 */}
          <div className="absolute inset-x-4 bottom-6 z-[1250] flex gap-1" aria-hidden="true">
            {LOOKS.map((l, j) => (
              <span key={l.m} className={`rw-tick ${j < index ? "past" : ""} ${j === index ? `cur ${playing && active && !reduced ? "run" : ""}` : ""}`} style={{ flex: j === index ? "0 0 64px" : "1 1 14px" }}>
                <span className="block h-[2px] overflow-hidden bg-black/10"><span key={`${index}-${playing}`} className="rw-fill block h-full bg-[#151413]" /></span>
              </span>
            ))}
          </div>
        </div>

        {/* Docked panel: the pieces of this look */}
        <div className="relative z-[1400] -mt-5 shrink-0 rounded-t-[20px] bg-white shadow-[0_-14px_30px_-22px_rgba(0,0,0,.35)]">
          <div key={`h${index}`} className="rw-card flex items-baseline justify-between px-4 pb-1.5 pt-3">
            <span className="truncate text-[14px] leading-tight">{look.name}</span>
            <span className="shrink-0 text-[9px] uppercase tracking-[0.16em] text-[#66625c]">{look.pieces.length} {multi ? "pieces" : "piece"}</span>
          </div>
          <ul className="flex snap-x snap-mandatory scroll-px-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none]" role="list">
            {look.pieces.map((q, n) => {
              const pc = P[q.id];
              const isAdded = added.has(q.id);
              return (
                <li key={`${index}-${q.id}`} className="rw-card grid shrink-0 snap-start grid-cols-[52px_minmax(0,1fr)_32px] items-center gap-2.5 py-1.5 pr-3 [&:not(:last-child)]:mr-3 [&:not(:last-child)]:border-r [&:not(:last-child)]:border-[#e4e4e4]" style={{ width: multi ? "calc(100% - 40px)" : "100%", animationDelay: `${n * 0.08 + 0.1}s` }}>
                  <span className="relative block aspect-[4/5] overflow-hidden bg-[#f3f3f2]">
                    <img data-thumb={q.id} src={`${IMG}/${q.id}.webp`} alt="" className="size-full object-contain" loading="lazy" />
                    <span className="absolute right-0.5 top-0.5 flex size-4 items-center justify-center rounded-full bg-white/90 text-[8px] font-semibold">{n + 1}</span>
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[8px] uppercase tracking-[0.14em] text-[#66625c]">{pc.type}</span>
                    <span className="line-clamp-2 text-[11px] font-medium leading-[13px]">{pc.name}</span>
                    <span className="text-[11px]">{eur(pc.price)}{size[q.id] && <span className="text-[#66625c]"> · {size[q.id]}</span>}</span>
                  </span>
                  <button
                    type="button"
                    className={`rw-add rw-press relative flex size-8 items-center justify-center rounded-full ${isAdded ? "done" : "hover:bg-[#f3f3f2]"}`}
                    aria-label={isAdded ? `In your bag: ${pc.name}` : `Add to bag: ${pc.name}`}
                    disabled={isAdded}
                    onClick={() => ask(q.id)}
                  >
                    <svg className="rw-plus" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M12 4v16M4 12h16" /></svg>
                    <svg className="rw-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4a2e1f" strokeWidth="1.8" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7" /></svg>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="px-4 pb-2.5 pt-1">
            {/* Split button: the price rolls when the look changes; it fills brown once the look is in the bag */}
            <button
              type="button"
              onClick={addAll}
              disabled={complete}
              aria-label={complete ? "Full look in your bag" : multi ? `Add full look for ${eur(deal)}` : `Add to bag for ${eur(total)}`}
              className={`rw-cta rw-press relative flex h-11 w-full items-stretch overflow-hidden bg-[#151413] text-[12px] font-medium text-white ${complete ? "done" : ""}`}
            >
              <span className="rw-cta-fill absolute inset-0 bg-[#4a2e1f]" aria-hidden="true" />
              <span className="relative flex w-[42%] items-center justify-center border-r border-white/15 text-[13px]">€<Odo value={deal.toFixed(2)} /></span>
              <span className="relative flex flex-1 items-center justify-center gap-1.5">
                {complete ? (
                  <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f6f1ea" strokeWidth="2" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7" /></svg><span className="text-[#f6f1ea]">In your bag</span></>
                ) : (
                  <>{multi ? "Add full look" : "Add to bag"}<Bag size={14} /></>
                )}
              </span>
            </button>
            <p className={`mt-1.5 h-3 text-center text-[9px] leading-3 text-[#66625c] transition-opacity duration-500 ${multi && !complete ? "opacity-100" : "opacity-0"}`} aria-hidden={!multi || complete}>
              Save {eur(saving)} on the look <s className="ml-1 opacity-70">{eur(total)}</s>
            </p>
          </div>
        </div>
      </div>

      {/* Size sheet */}
      <div className={`absolute inset-0 z-[1500] bg-black/35 transition-opacity duration-500 ${sheet ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={() => setSheet(null)} />
      <div className={`rw-sheet absolute inset-x-0 bottom-0 z-[1600] rounded-t-[20px] bg-white px-4 pb-5 pt-3 shadow-[0_-24px_60px_-24px_rgba(0,0,0,.4)] ${sheet ? "open" : ""}`} aria-hidden={!sheet}>
        <span className="mx-auto mb-3 block h-1 w-8 rounded-full bg-black/15" />
        {sheetPiece && (
          <>
            <div className="grid grid-cols-[46px_1fr] items-center gap-3 border-b border-[#e4e4e4] pb-3">
              <img data-sheet-thumb src={`${IMG}/${sheetPiece.id}.webp`} alt="" className="aspect-[4/5] w-full bg-[#f3f3f2] object-contain" />
              <span><span className="block text-[12px] font-medium">{sheetPiece.name}</span><span className="text-[11px] text-[#66625c]">{eur(sheetPiece.price)}</span></span>
            </div>
            <p className="mb-2 mt-3 text-[10px] text-[#66625c]">Size</p>
            <div ref={chipsRef} className="relative flex flex-wrap gap-1.5" role="radiogroup" aria-label="Size">
              <span
                className="rw-chip-mark pointer-events-none absolute left-0 top-0 rounded-full bg-[#151413]"
                style={mark ? { transform: `translate(${mark.x}px, ${mark.y}px)`, width: mark.w, height: mark.h } : { opacity: 0, width: 38, height: 28 }}
                aria-hidden="true"
              />
              {sheetPiece.sizes.map((v) => {
                const on = size[sheetPiece.id] === v;
                return (
                  <button key={v} type="button" role="radio" aria-checked={on} data-size={v} onClick={() => setSize((s) => ({ ...s, [sheetPiece.id]: v }))} className={`rw-press relative min-w-[38px] rounded-full border px-2.5 py-1.5 text-[11px] ${on ? "border-[#151413] text-white" : "border-[#c8c8c8]"}`}>{v}</button>
                );
              })}
            </div>
            <button
              type="button"
              disabled={!size[sheetPiece.id]}
              onClick={(e) => addOne(sheetPiece.id, e.currentTarget.parentElement?.querySelector<HTMLElement>("[data-sheet-thumb]"))}
              className="rw-press mt-4 h-11 w-full bg-[#151413] text-[12px] font-medium text-white disabled:opacity-40"
            >
              Add to bag{size[sheetPiece.id] ? ` — ${size[sheetPiece.id]}` : ""}
            </button>
          </>
        )}
      </div>

      {/* Packshots flying into the bag */}
      {flies.map((f) => (
        <img
          key={f.k}
          src={f.src}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute z-[1800] bg-[#f3f3f2] object-contain shadow-[0_10px_24px_-10px_rgba(0,0,0,.45)]"
          style={{ left: f.x, top: f.y, width: f.w, height: f.h }}
          ref={(el) => {
            if (!el || el.dataset.go) return;
            el.dataset.go = "1";
            const a = el.animate(
              [
                { transform: "translate(0,0) scale(1)", opacity: 1 },
                { transform: `translate(${f.tx * 0.45}px, ${f.ty * 0.45 - 70}px) scale(.62)`, opacity: 1, offset: 0.5 },
                { transform: `translate(${f.tx}px, ${f.ty}px) scale(.14)`, opacity: 0.4 },
              ],
              { duration: 760, delay: f.delay, easing: "cubic-bezier(.45,0,.2,1)", fill: "both" },
            );
            a.onfinish = () => landed(f.k);
          }}
        />
      ))}
      <p role="status" className="sr-only">{note}</p>
    </div>
  );
}
