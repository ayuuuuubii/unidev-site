"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { LoopState } from "../studio-app/Loop";
import { WEB02_GRADIENT } from "../studio/gradients";

const Shader = dynamic(() => import("../studio/LilacShader"), { ssr: false });
const sky = { ...WEB02_GRADIENT, color1: "#78baff", color2: "#bba5ff",
  color3: "#edfffa", speed: .18, brightness: 1.07, density: 1.1, strength: 2.65, grain: false, scale: 2.9 };

export function Sky({ enabled = true }: { enabled?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const device = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (device.connection?.saveData || navigator.hardwareConcurrency <= 4 || !enabled) return;
    const mq = matchMedia("(min-width: 769px) and (prefers-reduced-motion: no-preference)");
    const node = box.current!;
    let supported: boolean | undefined;
    let timer: number;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting && mq.matches));
    const sync = () => {
      observer.disconnect();
      clearTimeout(timer);
      if (!mq.matches || document.hidden) { setVisible(false); return; }
      // Let the entrance finish before asking the GPU to compile the plane.
      timer = window.setTimeout(() => {
        if (supported === undefined) {
          const test = document.createElement("canvas").getContext("webgl2");
          supported = !!test;
          test?.getExtension("WEBGL_lose_context")?.loseContext();
        }
        if (supported) observer.observe(node);
      }, 1200);
    };
    sync();
    mq.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      mq.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [enabled]);
  return <div ref={box} className="ud-sky" aria-hidden="true">{enabled && visible && <Shader settings={sky} />}</div>;
}

export function Friend({ pose }: { pose: LoopState }) {
  return <picture className="ud-friend">
    <source media="(prefers-reduced-motion: reduce)" srcSet={`/studio/loop/loop-${pose}-still.webp`} />
    <img width="220" height="220" src={`/studio/loop/loop-${pose}.webp`} alt="" />
  </picture>;
}

export function Phone({ slug, frame = "cover", priority = false }: {slug: string; frame?: string; priority?: boolean}) {
  return <div className="ud-phone" aria-hidden="true">
    <div className="ud-glass">
      <Image unoptimized draggable={false} src={`/previews/${slug}/${frame}.webp`} width={390} height={844} alt="" loading={priority ? "eager" : "lazy"} />
    </div>
  </div>;
}
