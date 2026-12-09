"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Check, Component, Frame, Rows3 } from "lucide-react";
import { LAYERS } from "./site-config";
import { layerT } from "./layer-timing";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const LayerPhone = dynamic(() => import("./LayerPhone"), { ssr: false });
const KIND_ICON = { frame: Frame, auto: Rows3, component: Component };

/**
 * One real screen, taken apart into its Figma layers. The section pins while the visitor scrolls and the layers
 * fly home one by one; the panel on the left ticks them off like Figma's layers list.
 * Small screens and reduced motion get the finished screen, still, with every layer listed as placed.
 */
export function Assemble() {
  const root = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const [mode, setMode] = useState<"still" | "three">("still");
  const [placed, setPlaced] = useState<number>(LAYERS.items.length);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const wide = matchMedia("(min-width: 900px) and (prefers-reduced-motion: no-preference)");
    const decide = () => {
      setMode(wide.matches ? "three" : "still");
      setPlaced(wide.matches ? 0 : LAYERS.items.length);
    };
    decide();
    wide.addEventListener("change", decide);
    return () => wide.removeEventListener("change", decide);
  }, []);

  useGSAP(
    () => {
      if (mode !== "three" || !root.current) return;
      const n = LAYERS.items.length;
      const st = ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "+=220%",
        pin: true,
        scrub: 0.7,
        onUpdate: (self) => {
          progress.current = self.progress;
          let count = 0;
          for (let i = 0; i < n; i++) if (layerT(self.progress, i) >= 0.96) count++;
          setPlaced((c) => (c === count ? c : count));
        },
      });
      ScrollTrigger.refresh();
      return () => st.kill();
    },
    { scope: root, dependencies: [mode], revertOnUpdate: true },
  );

  // Draw the scene only while the phone is on screen.
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (mode !== "three" || !stage.current) return;
    const io = new IntersectionObserver(([e]) => setRunning(e.isIntersecting), { rootMargin: "200px 0px" });
    io.observe(stage.current);
    return () => io.disconnect();
  }, [mode]);

  const onMove = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    pointer.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
  };

  const total = LAYERS.items.length;
  const done = placed >= total;

  return (
    <section ref={root} id="layers" aria-labelledby="layers-title" className="relative flex min-h-screen items-center">
      <div className="mx-auto grid w-[calc(100%-48px)] max-w-[1100px] items-center gap-8 md:grid-cols-[360px_1fr]">
        {/* The layers panel, like Figma's left sidebar */}
        <div className="st-layers-panel relative z-10 rounded-[22px] border border-white/80 bg-white/90 p-7 shadow-[0_40px_90px_-50px_rgba(20,10,90,0.45)] backdrop-blur-xl">
          <h2 id="layers-title" className="text-[34px]">
            {LAYERS.title}
          </h2>
          <p className="pt-3 text-[15px] leading-relaxed text-[#5e5e68]">{LAYERS.lead}</p>

          <div className="mt-6 rounded-[14px] border border-black/[0.08] bg-[#f4f4f6] p-2">
            <p className="flex items-center justify-between px-2 pb-2 pt-1 text-[12px] font-medium text-[#5e5e68]">
              <span>Layers</span>
              <span aria-live="polite">
                {placed} of {total} in place
              </span>
            </p>
            <ol className="flex flex-col gap-0.5">
              {LAYERS.items.map((l, i) => {
                const Icon = KIND_ICON[l.kind];
                const on = i < placed;
                const next = i === placed;
                return (
                  <li
                    key={l.name}
                    className={`flex items-center gap-2.5 rounded-[8px] px-2 py-1.5 text-[13px] transition-colors duration-300 ${
                      next ? "bg-select text-white" : on ? "text-ink" : "text-[#9a9aa6]"
                    }`}
                  >
                    <Icon aria-hidden="true" size={14} strokeWidth={2} className="shrink-0" />
                    <span className="flex-1 truncate">{l.name}</span>
                    <span className={`tabular-nums text-[11px] ${next ? "text-white/75" : "text-[#9a9aa6]"}`}>
                      {l.w}×{l.h}
                    </span>
                    <Check aria-hidden="true" size={13} strokeWidth={2.6} className={`shrink-0 transition-opacity duration-300 ${on ? "opacity-100 text-select" : "opacity-0"}`} />
                  </li>
                );
              })}
            </ol>
          </div>
          <p className={`pt-4 text-[13px] font-medium transition-colors duration-500 ${done ? "text-select" : "text-[#9a9aa6]"}`}>
            {done ? `${LAYERS.screen.app}, ready for iOS and Android.` : "Scroll to put the screen together."}
          </p>
        </div>

        {/* The phone */}
        {mode === "three" ? (
          <div ref={stage} className="relative h-[min(86vh,820px)]" onPointerMove={onMove} onPointerLeave={() => (pointer.current = { x: 0, y: 0 })}>
            <LayerPhone progress={progress} pointer={pointer} running={running} />
          </div>
        ) : (
          <div className="mx-auto w-[min(260px,70vw)]">
            <div className="st-phone">
              <Image src={LAYERS.screen.src} alt={LAYERS.screen.alt} width={390} height={844} sizes="260px" />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
