"use client";

/**
 * "Six apps, ready to be yours": the six real app designs we sell, fanned on a stage in iPhone frames. The front phone
 * runs the real app (public/apps/<id>, embed mode) so visitors can try it right there; the others show its screen.
 * A tab (or a side phone) brings an app to the front; under the tabs, its name, kind, two real flows and a link to
 * open it full screen. On phones the stage becomes a swipe row and each phone opens the app full screen.
 * People who ask for less motion get the switch without motion.
 */
import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { safeHref, type Section } from "./doc";
import { ek, Img, T } from "./edit";
import { refById, setReference } from "../studio-app/launch";
import { useReference } from "../studio-app/useReference";

const APPS = [
  { slug: "fennec-banking-app", app: "bank", tab: "Banking", name: "Fennec", kind: "Banking app", flows: ["Flip a card, or freeze it", "Send money with a slide"] },
  { slug: "m-snack-food-delivery-app", app: "food", tab: "Food", name: "M Snack", kind: "Food delivery app", flows: ["Menu with sizes and search", "Rider tracked live on the map"] },
  { slug: "wayfare-flight-booking-app", app: "flight", tab: "Flights", name: "Wayfare", kind: "Flight booking app", flows: ["Seat map with legroom rows", "A boarding pass that prints in"] },
  { slug: "kora-ai-assistant-app", app: "kora", tab: "AI", name: "Kora", kind: "AI assistant app", flows: ["Answers stream word by word", "Voice mode that listens and speaks"] },
  { slug: "stride-fitness-app", app: "stride", tab: "Fitness", name: "Stride", kind: "Fitness app", flows: ["Activity rings that fill in", "Guided workout player"] },
  { slug: "vela-fashion-shop-app", app: "vela", tab: "Fashion", name: "Vela", kind: "Fashion shop app", flows: ["Swatches recolour the product", "Bag, checkout and order tracking"] },
];
const N = APPS.length;
const SPRING = "cubic-bezier(.22,1.2,.36,1)";

const CSS = `
.gl-ph{transition:transform .8s ${SPRING},opacity .6s ease,filter .6s ease}
.gl-ph.side:hover{translate:0 -6px}
.gl-pill{transition:transform .5s ${SPRING},width .5s ${SPRING}}
.gl-tabs{scrollbar-width:none}.gl-tabs::-webkit-scrollbar{display:none}
.gl-row{scrollbar-width:none}.gl-row::-webkit-scrollbar{display:none}
.gl-tick{background:#dff3ea url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4.5 8.2l2.2 2.2 4.8-4.8' fill='none' stroke='%230e7c61' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/16px}
.gl-ref{display:inline-flex;align-items:center;gap:8px;border-radius:999px;padding:11px 20px;font-size:14px;font-weight:700;color:#fff;background:#0F2A22;transition:background-color .2s,transform .2s}
.gl-ref:hover{background:#17402f;transform:translateY(-1px)}
.gl-ref[aria-pressed=true]{background:#e3f4ec;color:#0e7c61;box-shadow:inset 0 0 0 1.5px #5DC8A0}
.gl-ref:focus-visible{outline:2px solid #0e7c61;outline-offset:3px}
@media (prefers-reduced-motion:reduce){.gl *{transition:none!important}}
`;

/** Where each phone sits on the fan, by its distance from the front one. */
function pose(j: number, cur: number) {
  let d = j - cur;
  if (d > N / 2) d -= N;
  if (d < -N / 2) d += N;
  const a = Math.abs(d);
  return {
    transform: `translateX(${d * 228}px) translateY(${a * a * 12 + a * 26}px) rotate(${d * 5}deg) scale(${1 - a * 0.14})`,
    zIndex: 10 - a,
    opacity: a > 2 ? 0 : 1 - a * 0.12,
    filter: a ? `saturate(${1 - a * 0.15})` : "none",
    side: a > 0,
    hidden: a > 2,
  };
}

function Screen({ slug, name, priority }: { slug: string; name: string; priority?: boolean }) {
  return (
    <Image
      src={`/previews/${slug}/cover.webp`}
      alt={`${name} app, home screen`}
      width={1170}
      height={2532}
      sizes="280px"
      priority={priority}
      className="block size-full rounded-[36px] object-cover"
    />
  );
}

/** The real app, running at its own 390 x 844 size and scaled into the 258 px screen. */
function Live({ app, name }: { app: string; name: string }) {
  const [ready, setReady] = useState(false);
  return (
    <iframe
      src={`/apps/${app}/index.html?embed=1&os=ios`}
      title={`${name} app, live demo`}
      onLoad={() => setReady(true)}
      className="absolute left-0 top-0 h-[844px] w-[390px] origin-top-left rounded-[54px] border-0 bg-white transition-opacity duration-500"
      style={{ transform: "scale(0.6615)", opacity: ready ? 1 : 0 }}
    />
  );
}

export function Gallery({ s }: { s: Section }) {
  const [cur, setCur] = useState(0);
  const [picked] = useReference();
  // Pick an app as the reference for the customer's own app, then bring them to the prompt at the top.
  const pickRef = (id: string) => {
    setReference(refById(id));
    const box = document.getElementById("hero-prompt");
    box?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    setTimeout(() => box?.focus({ preventScroll: true }), 500);
  };
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const [pill, setPill] = useState({ x: 0, w: 0 });
  const app = APPS[cur];
  const stage = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  // Start the live app only once the section comes near the screen.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useLayoutEffect(() => {
    const measure = () => {
      const t = tabs.current[cur];
      if (t) setPill({ x: t.offsetLeft, w: t.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [cur]);

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (cur + step + N) % N;
    setCur(next);
    tabs.current[next]?.focus();
  };

  return (
    <section {...ek(s)} id={s.type === "gallery" ? "gallery" : undefined} aria-labelledby={`${s.id}-title`} className="gl relative scroll-mt-4 flex flex-col items-center overflow-hidden px-6 pb-20 pt-16 text-center">
      <style>{CSS}</style>
      <Img s={s} f="bg" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="relative flex max-w-[620px] flex-col items-center">
        <T s={s} f="eyebrow" as="p" className="text-[12px] font-semibold tracking-[0.2px] text-[#0e7c61]" />
        <T s={s} f="title" as="h2" id={`${s.id}-title`} className="mt-3.5 whitespace-pre-line text-[clamp(34px,4vw,52px)] font-bold leading-[1.06] tracking-[-0.045em] text-[#0F2A22]" />
        <T s={s} f="sub" as="p" className="mt-4 max-w-[520px] text-[17px] leading-[27px] text-[#2C4A3F]" />
        <div className="mt-6 flex gap-2.5">
          <T
            s={s}
            f="btn1"
            as={Link}
            href={safeHref(s.props.btn1Href)}
            className="rounded-full border border-[rgba(15,42,34,0.12)] bg-white px-5 py-2.5 text-[15px] font-semibold text-[#0F2A22] transition-transform active:scale-[.97]"
          />
          <T
            s={s}
            f="btn2"
            as="a"
            href={safeHref(s.props.btn2Href)}
            className="rounded-full bg-[#FF7A1A] px-5 py-2.5 text-[15px] font-semibold text-[#2B1400] transition-[transform,background-color] hover:bg-[#FF8F3D] active:scale-[.97]"
          />
        </div>
      </div>

      {/* Desktop: the fan */}
      <div ref={stage} id={`${s.id}-stage`} className="relative mx-auto mt-11 hidden h-[650px] w-full max-w-[1200px] md:block">
        {APPS.map((a, j) => {
          const p = pose(j, cur);
          return (
            <div
              key={a.slug}
              aria-hidden={p.hidden || undefined}
              className={`gl-ph ${p.side ? "side" : ""} absolute left-1/2 top-5 -ml-[138px] aspect-[1170/2532] w-[276px] rounded-[44px] bg-[#111] p-[9px] shadow-[0_50px_80px_-40px_rgba(6,40,30,.55)]`}
              style={{ transform: p.transform, zIndex: p.zIndex, opacity: p.opacity, filter: p.filter }}
            >
              <div className="relative size-full overflow-hidden rounded-[36px]">
                <Screen slug={a.slug} name={a.name} priority={j === 0} />
                {j === cur && near && <Live key={a.app} app={a.app} name={a.name} />}
              </div>
              {p.side && (
                <button type="button" tabIndex={-1} onClick={() => setCur(j)} aria-label={`Show ${a.name}`} className="absolute inset-0 cursor-pointer rounded-[44px]" />
              )}
            </div>
          );
        })}
      </div>

      {/* Phones: a swipe row */}
      <div className="gl-row -mx-6 mt-8 flex w-[calc(100%+48px)] snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-6 pt-2 md:hidden">
        {APPS.map((a) => (
          <div key={a.slug} className="flex w-[220px] shrink-0 snap-center flex-col items-center gap-3">
            <a
              href={`/apps/${a.app}/index.html`}
              aria-label={`Open ${a.name}, live demo`}
              className="gl-ph relative aspect-[1170/2532] w-full rounded-[40px] bg-[#111] p-2 shadow-[0_30px_50px_-30px_rgba(6,40,30,.55)]"
            >
              <Screen slug={a.slug} name={a.name} />
              <span className="absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0F2A22]/90 px-3 py-1.5 text-[12px] font-semibold text-white">Tap to try it</span>
            </a>
            <button type="button" onClick={() => pickRef(a.app)} aria-pressed={picked?.id === a.app} className="gl-ref">
              {picked?.id === a.app ? "Reference picked" : `Use ${a.name} as reference`}
            </button>
          </div>
        ))}
      </div>

      {/* Tabs and the front app's details (desktop) */}
      <div className="relative z-30 hidden flex-col items-center md:flex">
        <div role="tablist" aria-label="App designs" onKeyDown={onKey} className="gl-tabs relative mt-2 inline-flex gap-1.5 rounded-full border border-white/90 bg-white/70 p-1.5">
          <span aria-hidden="true" className="gl-pill absolute bottom-1.5 left-0 top-1.5 rounded-full bg-[#0F2A22]" style={{ width: pill.w, transform: `translateX(${pill.x}px)` }} />
          {APPS.map((a, j) => (
            <button
              key={a.slug}
              ref={(el) => { tabs.current[j] = el; }}
              type="button"
              role="tab"
              aria-selected={j === cur}
              aria-controls={`${s.id}-stage`}
              tabIndex={j === cur ? 0 : -1}
              onClick={() => setCur(j)}
              className={`relative z-[1] rounded-full px-4 py-2 text-[14px] font-medium transition-colors duration-300 ${j === cur ? "text-white" : "text-[#2C4A3F] hover:text-[#0F2A22]"}`}
            >
              {a.tab}
            </button>
          ))}
        </div>
        <div key={app.slug} className="mt-6" aria-live="polite">
          <p>
            <b className="text-[20px] tracking-[-0.02em] text-[#0F2A22]">{app.name}</b>
            <span className="ml-2 text-[14px] text-[#5b6f67]">{app.kind}</span>
          </p>
          <ul className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2">
            {app.flows.map((f) => (
              <li key={f} className="flex items-center gap-2 text-[13.5px] text-[#2C4A3F]">
                <span aria-hidden="true" className="gl-tick size-4 shrink-0 rounded-full" />
                {f}
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => pickRef(app.app)} aria-pressed={picked?.id === app.app} className="gl-ref mt-5">
            {picked?.id === app.app ? `${app.name} is your reference` : `Use ${app.name} as reference`}
          </button>
          <p className="mt-3.5 text-[14px] text-[#2C4A3F]">
            <span className="mr-1.5 inline-block size-2 animate-pulse rounded-full bg-[#22b07d] align-middle" aria-hidden="true" />
            Live: tap and scroll the app above.{" "}
            <a href={`/apps/${app.app}/index.html`} className="font-semibold text-[#0e7c61] hover:underline">
              Open {app.name} full screen
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
