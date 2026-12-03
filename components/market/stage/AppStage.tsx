"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/market";
import type { StageApp } from "@/components/market/stage/StageCanvas";

// three.js only loads in the browser, once the stage is close to the screen.
const StageCanvas = dynamic(() => import("@/components/market/stage/StageCanvas"), { ssr: false });

const short = (p: Product) => p.title.split(" ")[0];
const screensOf = (p: Product) => [p.cover, ...p.gallery];

/**
 * The dark band under the hero: three phones in a live 3D scene (an Android each side of an iPhone-style phone),
 * showing the real screens of the app designs. Pick an app to put it in the middle.
 */
export function AppStage({ products }: { products: Product[] }) {
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0.5);
  const [mid, setMid] = useState(Math.min(1, products.length - 1));
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "600px" });
    io.observe(el);
    // 0 when the band enters from below, 1 when it leaves at the top: drives the phones' turn and spread.
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      progress.current = Math.min(1, Math.max(0, 1 - (r.bottom / (innerHeight + r.height))));
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { io.disconnect(); removeEventListener("scroll", onScroll); };
  }, []);

  if (products.length < 3) return null;
  const at = (n: number) => products[(n + products.length) % products.length];
  const trio = [at(mid - 1), at(mid), at(mid + 1)];
  const apps: StageApp[] = trio.map((p) => ({ slug: p.slug, screens: screensOf(p) }));
  const centre = trio[1];

  return (
    <section ref={section} className="mk-stage3d" aria-labelledby="stage-title">
      <div className="mk-wrap mk-stage3d-head">
        <h2 className="mk-h2" id="stage-title">{products.length} app designs.<br />Every screen in real code.</h2>
        <p>iOS and Android, built in HTML, CSS and JavaScript. Turn them, open the demo, ship it as your own.</p>
      </div>
      <div className={ready ? "mk-stage3d-scene is-ready" : "mk-stage3d-scene"}>
        {/* Shown until the 3D scene is ready, and for anyone without WebGL. */}
        <div className="mk-stage3d-still" aria-hidden="true">
          {trio.map((p, n) => (
            <span key={p.id} className={`mk-phone mk-stage3d-still-${n}`}>
              <span className="mk-phone-screen"><Image src={p.cover} alt="" fill sizes="(max-width: 767px) 40vw, 300px" /></span>
            </span>
          ))}
        </div>
        {near && <StageCanvas apps={apps} progress={progress} onReady={onReady} />}
      </div>
      <div className="mk-wrap mk-stage3d-foot">
        <div className="mk-stage3d-tabs" role="group" aria-label="Put an app in the middle">
          {products.map((p, n) => (
            <button key={p.id} type="button" aria-pressed={n === mid} onClick={() => setMid(n)}>{short(p)}</button>
          ))}
        </div>
        <div className="mk-stage3d-cta">
          <Link className="mk-btn mk-btn-onDark" href={`/product/${centre.slug}`}>
            <span className="mk-btn-text"><small>{centre.title.replace(/ app$/, "")}</small>See the app</span>
          </Link>
          {centre.demo_url && (
            <a className="mk-btn mk-btn-line mk-btn-dark" href={centre.demo_url} target="_blank" rel="noopener">
              <span className="mk-btn-text"><small>Live</small>Open demo</span>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
