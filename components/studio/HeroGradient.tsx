"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { GradientSettings } from "./gradients";

// The customer's gradient, drawn by uniDev's own shader. Web only; mounted once, as the page background.
const SG = dynamic(() => import("./LilacShader"), { ssr: false });

/**
 * The customer's gradient: the live shader where it is cheap and wanted, otherwise a still.
 * Still when: reduced motion, small screens, Save-Data, or few CPU cores. Paused when off screen.
 */
export function HeroGradient({ settings, className = "" }: { settings: GradientSettings; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [moving, setMoving] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    const decide = () => {
      const cheap = (nav.hardwareConcurrency ?? 8) <= 4 || nav.connection?.saveData === true || innerWidth < 640;
      setLive(!cheap);
      setMoving(!reduce.matches);
    };
    decide();
    reduce.addEventListener("change", decide);
    const io = new IntersectionObserver(([e]) => setMoving(e.isIntersecting && !reduce.matches), { threshold: 0 });
    if (ref.current) io.observe(ref.current);
    const t = setTimeout(() => setReady(true), 400);
    return () => {
      reduce.removeEventListener("change", decide);
      io.disconnect();
      clearTimeout(t);
    };
  }, []);

  return (
    <div ref={ref} className={`st-sky ${className}${ready && live ? " is-live" : ""}`} aria-hidden="true">
      <div className="st-sky-still" style={{ "--g1": settings.color1, "--g2": settings.color2, "--g3": settings.color3 } as React.CSSProperties} />
      {live && (
        <div className="st-sky-live">
          <SG settings={settings} moving={moving} />
        </div>
      )}
    </div>
  );
}
