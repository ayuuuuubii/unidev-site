"use client";

/*
 * Phone-only shopping layer for the homepage (hidden from 768px up, where the desktop scroll story runs):
 * - MobileStories: story circles that open a full-screen viewer of each template, light and dark
 * - MobileDeck: a stack of template cards you swipe through
 * - BuyBar: a bar under the thumb with the template on top of the deck and its Buy button
 * - LivePhone: a phone with the real, running template that scrolls as the page scrolls
 */

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowLeft, ArrowRight, ExternalLink, Moon, ShoppingBag, Sun, X } from "lucide-react";
import { bundles, formatPrice, templates, type Product } from "@/lib/catalog";
import { useCheckout } from "@/components/Checkout";

const bundle = bundles[0];
const slug = (p: Product) => p.demo ?? "portfolio";
const shot = (s: string, theme: "light" | "dark") => `/shots/${s}-${theme}-phone.webp`;
/* Which part of the tall phone screenshot to frame (object-position y) */
const FOCUS: Record<string, string> = { portfolio: "40%", agency: "34%", saas: "4%" };
const TINT: Record<string, string> = { portfolio: "var(--peach)", agency: "var(--ice)", saas: "var(--butter)" };

/* ───────── Shared state: which template is on top of the deck ───────── */

type Shop = { index: number; setIndex: (i: number) => void };
const ShopCtx = createContext<Shop>({ index: 0, setIndex: () => {} });

export function MobileShopProvider({ children }: { children: React.ReactNode }) {
  const [index, setIndex] = useState(0);
  return <ShopCtx.Provider value={{ index, setIndex }}>{children}</ShopCtx.Provider>;
}

const useReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ───────── Stories ───────── */

type StoryItem = { key: string; name: string; product: Product; frames: { src: string; caption: string }[] };

const STORIES: StoryItem[] = [
  ...templates.map((t) => ({
    key: slug(t),
    name: t.name,
    product: t,
    frames: [
      { src: shot(slug(t), "light"), caption: "Light theme" },
      { src: shot(slug(t), "dark"), caption: "Dark theme" },
    ],
  })),
  {
    key: "bundle",
    name: "Bundle",
    product: bundle,
    frames: templates.map((t) => ({ src: shot(slug(t), "light"), caption: `${t.name}, included` })),
  },
];

const FRAME_MS = 4200;

export function MobileStories() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <ul className="m-stories m-only" role="list" aria-label="Template stories">
        {STORIES.map((s, i) => (
          <li key={s.key}>
            <button type="button" className={`m-story${s.key === "bundle" ? " is-bundle" : ""}`} onClick={() => setOpen(i)}>
              <span className="m-story-ring">
                {s.key === "bundle" ? (
                  <span className="m-story-stack" aria-hidden="true">
                    {templates.map((t) => (
                      <img key={t.id} src={shot(slug(t), "light")} alt="" />
                    ))}
                  </span>
                ) : (
                  <img src={s.frames[0].src} alt="" />
                )}
              </span>
              <span className="m-story-name">{s.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null && <StoryViewer start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function StoryViewer({ start, onClose }: { start: number; onClose: () => void }) {
  const { buy } = useCheckout();
  const [story, setStory] = useState(start);
  const [frame, setFrame] = useState(0);
  const [paused, setPaused] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const s = STORIES[story];
  const reduce = useReducedMotion();

  const next = useCallback(() => {
    if (frame < s.frames.length - 1) setFrame(frame + 1);
    else if (story < STORIES.length - 1) {
      setStory(story + 1);
      setFrame(0);
    } else onClose();
  }, [frame, story, s.frames.length, onClose]);

  const prev = useCallback(() => {
    if (frame > 0) setFrame(frame - 1);
    else if (story > 0) {
      setStory(story - 1);
      setFrame(STORIES[story - 1].frames.length - 1);
    }
  }, [frame, story]);

  // Auto-advance, paused while the finger is down. Reduced motion: no auto-advance.
  useEffect(() => {
    if (paused || reduce) return;
    const t = setTimeout(next, FRAME_MS);
    return () => clearTimeout(t);
  }, [next, paused, reduce, story, frame]);

  // Keyboard controls read the latest handlers through a ref, so the listener is added once.
  const keys = useRef({ next, prev, onClose });
  keys.current = { next, prev, onClose };

  // On open: lock page scroll, focus the close button, animate in. On close: restore and return focus.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const opener = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    gsap.fromTo(dialogRef.current, { autoAlpha: 0, scale: 0.94 }, { autoAlpha: 1, scale: 1, duration: useReducedMotion() ? 0 : 0.35, ease: "power3.out" });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") keys.current.onClose();
      if (e.key === "ArrowRight") keys.current.next();
      if (e.key === "ArrowLeft") keys.current.prev();
    };
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", key);
      opener?.focus({ preventScroll: true });
    };
  }, []);

  // Swipe down to close.
  const startY = useRef(0);
  const p = s.product;
  const isBundle = s.key === "bundle";

  return (
    <div
      ref={dialogRef}
      className="m-viewer"
      role="dialog"
      aria-modal="true"
      aria-label={`${s.name} story`}
      onPointerDown={(e) => {
        startY.current = e.clientY;
        setPaused(true);
      }}
      onPointerUp={(e) => {
        setPaused(false);
        if (e.clientY - startY.current > 90) onClose();
      }}
      onPointerCancel={() => setPaused(false)}
    >
      <div className="m-viewer-bars" aria-hidden="true">
        {s.frames.map((_, i) => (
          <span key={i}>
            <i
              key={`${story}-${frame}-${i}`}
              className={i < frame ? "is-done" : i === frame ? (reduce ? "is-done" : "is-on") : ""}
              style={{ animationDuration: `${FRAME_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
            />
          </span>
        ))}
      </div>

      <div className="m-viewer-head">
        <span className="m-viewer-avatar" style={{ background: TINT[s.key] ?? "var(--lav)" }} aria-hidden="true" />
        <span className="m-viewer-title">
          <b>{s.name}</b>
          <small>{s.frames[frame].caption}</small>
        </span>
        <button ref={closeRef} type="button" className="m-icon-btn" onClick={onClose} aria-label="Close story">
          <X aria-hidden="true" />
        </button>
      </div>

      <div className="m-viewer-screen">
        {s.frames.map((f, i) => (
          <img key={f.src + i} src={f.src} alt={i === frame ? `${s.name}, ${f.caption.toLowerCase()}, on a phone` : ""} className={i === frame ? "is-on" : ""} />
        ))}
        <button type="button" className="m-viewer-tap is-prev" onClick={prev} aria-label="Previous" />
        <button type="button" className="m-viewer-tap is-next" onClick={next} aria-label="Next" />
      </div>

      <div className="m-viewer-actions">
        {!isBundle && (
          <a className="btn btn-secondary" href={`/demos/${slug(p)}/index.html`} target="_blank" rel="noopener">
            Live demo <ExternalLink className="i-out" aria-hidden="true" />
          </a>
        )}
        <button type="button" className="btn btn-primary" onClick={() => buy(p.priceId, isBundle ? p.name : `${p.name} template`)}>
          <ShoppingBag aria-hidden="true" /> Buy for {formatPrice(p)}
        </button>
      </div>
    </div>
  );
}

/* ───────── Swipe deck ───────── */

export function MobileDeck() {
  const { index, setIndex } = useContext(ShopCtx);
  const stackRef = useRef<HTMLDivElement>(null);
  const n = templates.length;
  const busy = useRef(false);

  // Lay the cards out as a stack whenever the top card changes.
  const layout = useCallback(
    (animate: boolean) => {
      const cards = stackRef.current?.querySelectorAll<HTMLElement>(".m-card");
      if (!cards) return;
      cards.forEach((el, i) => {
        const depth = (i - index + n) % n; // 0 = top
        gsap.to(el, {
          x: 0,
          y: depth * 14,
          rotation: depth === 0 ? 0 : depth % 2 ? 4 : -4,
          scale: 1 - depth * 0.06,
          zIndex: n - depth,
          duration: animate ? 0.5 : 0,
          ease: "power3.out",
          overwrite: true,
        });
        el.setAttribute("aria-hidden", depth === 0 ? "false" : "true");
        el.inert = depth !== 0;
      });
    },
    [index, n],
  );

  useEffect(() => layout(!useReducedMotion()), [layout]);

  const go = useCallback(
    (dir: 1 | -1) => {
      if (busy.current) return;
      const top = stackRef.current?.querySelectorAll<HTMLElement>(".m-card")[index];
      const nextIndex = (index + dir + n) % n;
      if (!top || useReducedMotion()) return setIndex(nextIndex);
      busy.current = true;
      gsap.to(top, {
        x: dir * window.innerWidth * 0.9,
        rotation: dir * 18,
        duration: 0.32,
        ease: "power2.in",
        onComplete: () => {
          busy.current = false;
          setIndex(nextIndex);
        },
      });
    },
    [index, n, setIndex],
  );

  // Drag the top card with a finger; past a threshold it flies off and the next one comes up.
  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let dragging: HTMLElement | null = null;
    let horizontal: boolean | null = null;

    const down = (e: PointerEvent) => {
      const card = (e.target as Element).closest<HTMLElement>(".m-card");
      if (!card || card.inert || busy.current || (e.target as Element).closest("a, button")) return;
      dragging = card;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      horizontal = null;
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (horizontal === null && Math.abs(dx) + Math.abs(dy) > 8) horizontal = Math.abs(dx) > Math.abs(dy);
      if (!horizontal) return;
      gsap.set(dragging, { x: dx, rotation: dx / 18 });
    };
    const up = () => {
      if (!dragging) return;
      const card = dragging;
      dragging = null;
      if (horizontal && Math.abs(dx) > 70) go(dx < 0 ? 1 : -1);
      else gsap.to(card, { x: 0, rotation: 0, duration: 0.6, ease: "elastic.out(1, 0.5)" });
    };

    stack.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      stack.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [go]);

  return (
    <div className="m-deck m-only" aria-roledescription="carousel" aria-label="Templates">
      <div className="m-stack" ref={stackRef}>
        {templates.map((t, i) => (
          <article
            key={t.id}
            className="m-card"
            style={{ "--c": TINT[slug(t)] } as React.CSSProperties}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${n}: ${t.name}`}
          >
            <div className="m-card-screen">
              <img src={shot(slug(t), "light")} alt={`${t.name} template on a phone`} draggable={false} style={{ objectPosition: `50% ${FOCUS[slug(t)]}` }} />
              <img className="m-card-dark" src={shot(slug(t), "dark")} alt="" draggable={false} style={{ objectPosition: `50% ${FOCUS[slug(t)]}` }} />
            </div>
            <div className="m-card-meta">
              <span>
                <b>{t.name}</b>
                <small>Light and dark · ZIP</small>
              </span>
              <em>{formatPrice(t)}</em>
            </div>
          </article>
        ))}
      </div>

      <div className="m-deck-nav">
        <button type="button" className="m-icon-btn" onClick={() => go(-1)} aria-label="Previous template">
          <ArrowLeft aria-hidden="true" />
        </button>
        <span className="m-dots" aria-live="polite">
          {templates.map((t, i) => (
            <i key={t.id} className={i === index ? "is-on" : ""} />
          ))}
          <span className="sr-only">
            {templates[index].name}, {index + 1} of {n}
          </span>
        </span>
        <button type="button" className="m-icon-btn" onClick={() => go(1)} aria-label="Next template">
          <ArrowRight aria-hidden="true" />
        </button>
      </div>
      <p className="m-hint" aria-hidden="true">
        Swipe the cards
      </p>
    </div>
  );
}

/* ───────── Buy bar ───────── */

export function BuyBar() {
  const { index } = useContext(ShopCtx);
  const { buy } = useCheckout();
  const [shown, setShown] = useState(false);
  const t = templates[index];

  // Shown once the hero is behind you, but never on top of other buy buttons: it steps aside over the
  // live phone, the template cards, pricing, the closing call to action and the footer.
  useEffect(() => {
    const blockers = Array.from(document.querySelectorAll(".m-live, #templates, #pricing, .cta, footer"));
    const covering = new Set<Element>();
    const update = () => setShown(window.scrollY > window.innerHeight * 0.6 && covering.size === 0);
    let io: IntersectionObserver | null = null;
    const watch = () => {
      io?.disconnect();
      covering.clear();
      // Only the strip at the bottom of the screen, where the bar sits, matters.
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => (e.isIntersecting ? covering.add(e.target) : covering.delete(e.target)));
          update();
        },
        { rootMargin: `-${Math.max(0, window.innerHeight - 120)}px 0px 0px 0px` },
      );
      blockers.forEach((el) => io!.observe(el));
    };
    watch();
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", watch);
    return () => {
      io?.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", watch);
    };
  }, []);

  return (
    <div className={`m-buybar m-only${shown ? " is-on" : ""}`} aria-hidden={!shown} inert={!shown}>
      <img src={shot(slug(t), "light")} alt="" />
      <span className="m-buybar-name">
        <b key={t.id}>{t.name}</b>
        <small>{formatPrice(t)} · one-time</small>
      </span>
      <a className="m-icon-btn" href={`/demos/${slug(t)}/index.html`} target="_blank" rel="noopener" aria-label={`Open the ${t.name} live demo`}>
        <ExternalLink aria-hidden="true" />
      </a>
      <button type="button" className="btn btn-primary btn-sm" onClick={() => buy(t.priceId, `${t.name} template`)}>
        Buy
      </button>
    </div>
  );
}

/* ───────── Live phone ───────── */

const SCREEN_W = 390; // the template renders at a real phone width, then is scaled into the frame

export function LivePhone() {
  const [current, setCurrent] = useState(0);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const userTheme = useRef(false); // once the visitor picks a theme, scrolling stops changing it
  const [load, setLoad] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const progress = useRef(0);
  const t = templates[current];

  // Load the iframe only when the section gets close.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setLoad(true), { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Fit the 390px-wide page into the phone screen.
  useEffect(() => {
    const screen = screenRef.current;
    const frame = frameRef.current;
    if (!screen || !frame) return;
    const fit = () => {
      const s = screen.clientWidth / SCREEN_W;
      frame.style.transform = `scale(${s})`;
      frame.style.height = `${screen.clientHeight / s}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(screen);
    return () => ro.disconnect();
  }, [load]);

  const applyTheme = useCallback((value: "light" | "dark") => {
    try {
      frameRef.current?.contentDocument?.documentElement.setAttribute("data-theme", value);
    } catch {}
  }, []);

  const applyScroll = useCallback(() => {
    try {
      const w = frameRef.current?.contentWindow;
      const d = w?.document.documentElement;
      if (!w || !d) return;
      const max = d.scrollHeight - w.innerHeight;
      w.scrollTo({ top: max * 0.82 * progress.current, behavior: "instant" as ScrollBehavior });
    } catch {}
  }, []);

  // Pin the section and let the page scroll drive the phone; halfway through the theme turns dark.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    const mm = gsap.matchMedia();
    mm.add("(max-width: 767px) and (prefers-reduced-motion: no-preference)", () => {
      const st = ScrollTrigger.create({
        trigger: wrap,
        start: () => `top ${parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 68}px`,
        end: "+=170%",
        pin: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          progress.current = self.progress;
          applyScroll();
          if (!userTheme.current) setTheme(self.progress > 0.5 ? "dark" : "light");
        },
      });
      // Images and fonts above this section load after it is measured and push it down the page.
      // Re-measure whenever the page height changes, so the pin starts where the section really is.
      let timer: ReturnType<typeof setTimeout> | undefined;
      let lastH = document.body.scrollHeight;
      const ro = new ResizeObserver(() => {
        const h = document.body.scrollHeight;
        if (Math.abs(h - lastH) < 2) return;
        lastH = h;
        clearTimeout(timer);
        timer = setTimeout(() => ScrollTrigger.refresh(), 150);
      });
      ro.observe(document.body);
      const onLoad = () => ScrollTrigger.refresh();
      window.addEventListener("load", onLoad);
      document.fonts?.ready.then(onLoad);
      return () => {
        ro.disconnect();
        clearTimeout(timer);
        window.removeEventListener("load", onLoad);
        st.kill();
      };
    });
    return () => mm.revert();
  }, [applyScroll]);

  useEffect(() => applyTheme(theme), [theme, applyTheme]);

  const pick = (i: number) => {
    if (i === current) return;
    setCurrent(i);
  };

  return (
    <div className="m-live m-only" ref={wrapRef}>
      <div className="m-phone">
        <span className="m-phone-island" aria-hidden="true" />
        <div className="m-phone-screen" ref={screenRef}>
          {load && (
            <iframe
              ref={frameRef}
              key={t.id}
              title={`${t.name} template, live`}
              src={`/demos/${slug(t)}/index.html?theme=light`}
              width={SCREEN_W}
              tabIndex={-1}
              onLoad={() => {
                applyTheme(theme);
                applyScroll();
              }}
            />
          )}
        </div>
      </div>

      <div className="m-live-controls">
        <div className="m-seg" role="group" aria-label="Template in the phone">
          {templates.map((x, i) => (
            <button key={x.id} type="button" aria-pressed={i === current} onClick={() => pick(i)}>
              {x.name.replace(" launch", "")}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="m-icon-btn"
          aria-label={theme === "dark" ? "Show light theme" : "Show dark theme"}
          onClick={() => {
            userTheme.current = true;
            setTheme(theme === "dark" ? "light" : "dark");
          }}
        >
          {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        </button>
      </div>
      <p className="m-hint">This is the real template running. Keep scrolling to look around.</p>
    </div>
  );
}
