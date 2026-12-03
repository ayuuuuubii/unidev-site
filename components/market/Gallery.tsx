"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Phone, MiniPhone } from "@/components/market/Phone";
import type { StageApp } from "@/components/market/stage/StageCanvas";

// three.js only loads in the browser, after the page has painted.
const StageCanvas = dynamic(() => import("@/components/market/stage/StageCanvas"), { ssr: false });

const rotate = (list: string[], by: number) => list.map((_, n) => list[(n + by) % list.length]);

/**
 * Product page gallery. Mobile products: three phones in a live 3D scene showing the app's real screens
 * (the flat phones show until it's ready, and stay for anyone without WebGL). Web products: one large preview
 * that tilts in 3D with the pointer. Thumbnails pick the screen.
 */
export function Gallery({ title, kind, shots, tone }: { title: string; kind: "mobile" | "web" | "dashboard"; shots: string[]; tone: string }) {
  const [i, setI] = useState(0);
  const mobile = kind === "mobile";
  const pick = useRef(0);
  const progress = useRef(0.5);
  const [webgl, setWebgl] = useState(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    if (!mobile || shots.length === 0) return;
    try {
      const c = document.createElement("canvas");
      setWebgl(Boolean(c.getContext("webgl2") || c.getContext("webgl")));
    } catch { /* stays flat */ }
  }, [mobile, shots.length]);

  const choose = (n: number) => { setI(n); pick.current = n; };

  // The middle phone shows the chosen screen, the side phones the next two.
  const trio = [0, 1, 2].map((n) => shots[(i + n) % shots.length]);
  const apps: StageApp[] = [
    { slug: "left", screens: rotate(shots, 1) },
    { slug: "mid", screens: shots },
    { slug: "right", screens: rotate(shots, 2) },
  ];

  return (
    <div className="mk-gallery">
      <div className={`mk-gallery-main ${mobile ? "is-phone" : "is-web"}${ready ? " is-3d" : ""}`} style={{ ["--tone" as string]: tone }}>
        {mobile ? (
          <>
            <div className="mk-gallery-phones" aria-hidden={ready || undefined}>
              {trio.map((s, n) => <Phone key={`${s}-${n}`} src={s} alt={`${title}, screen ${((i + n) % shots.length) + 1}`} sizes="(max-width: 960px) 34vw, 210px" priority={n === 0} />)}
            </div>
            {webgl && (
              <div className="mk-gallery-3d" role="img" aria-label={`${title}, three phones showing the app's screens`}>
                <StageCanvas apps={apps} progress={progress} onReady={onReady} pick={pick} fill />
              </div>
            )}
          </>
        ) : (
          <TiltPreview src={shots[i]} alt={`${title}, preview ${i + 1}`} />
        )}
      </div>
      {shots.length > 1 && (
        <div className="mk-thumbs" role="group" aria-label="Previews">
          {shots.map((s, n) => (
            <button key={s} type="button" aria-pressed={n === i} aria-label={`Show preview ${n + 1}`} onClick={() => choose(n)} className={mobile ? "is-phone-thumb" : ""} style={mobile ? { background: tone } : undefined}>
              {mobile ? (
                <span style={{ position: "absolute", left: "50%", top: 8, width: "38%", translate: "-50% 0" }}><MiniPhone src={s} alt="" sizes="60px" /></span>
              ) : (
                <Image src={s} alt="" fill sizes="160px" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** A web preview set in 3D: it leans back slightly and turns toward the pointer. Still for reduced motion. */
function TiltPreview({ src, alt }: { src: string; alt: string }) {
  const box = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    const el = box.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 8}deg`);
    el.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
  };
  const leave = () => { box.current?.style.removeProperty("--rx"); box.current?.style.removeProperty("--ry"); };
  return (
    <div ref={box} className="mk-tilt" onPointerMove={move} onPointerLeave={leave}>
      <div className="mk-tilt-card">
        <Image src={src} alt={alt} width={1440} height={900} sizes="(max-width: 960px) 90vw, 760px" priority />
      </div>
    </div>
  );
}
