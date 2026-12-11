"use client";

import { ShaderFill } from "@figma/expressive-components";
import { useEffect, useState } from "react";
import {
  manifest,
  render,
  setup,
} from "@/lib/custom-effects/CodeComponentId_1203a43a711551e565d7e8d6e787d0f991e6b06f_a0bd57abd928bbc3504932ba8fea3ae8f89361aa";

type RGBA = { r: number; g: number; b: number; a: number };
export type GradientParams = {
  density: number;
  angle: number;
  brightness: number;
  speed: number;
  color1: RGBA;
  color2: RGBA;
  color3: RGBA;
  grainOn: boolean;
  waveStrength: number;
};

/** The Figma "Animated ShaderGradient" fill (WebGPU). Browsers without WebGPU show the CSS background under it. */
export function Gradient({ params, className = "" }: { params: GradientParams; className?: string }) {
  return <ShaderFill className={`absolute inset-0 ${className}`} shader={{ setup, render, params, manifest }} />;
}

/**
 * The same shader, started only once the page has loaded and the hero entrance has played, when the browser is
 * idle: compiling it blocks the main thread for a moment (about 0.7 s on a laptop), which made the entrance stutter.
 * It then fades in over the CSS gradient under it, so the switch is invisible.
 */
export function DeferredGradient({ params, className = "" }: { params: GradientParams; className?: string }) {
  const [on, setOn] = useState(false);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let idle = 0;
    let timer = 0;
    const start = () => {
      timer = window.setTimeout(() => {
        const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1));
        idle = ric(() => setOn(true), { timeout: 2000 }) as unknown as number;
      }, 2000);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      clearTimeout(timer);
      window.cancelIdleCallback?.(idle);
    };
  }, []);
  useEffect(() => {
    if (!on) return;
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    return () => cancelAnimationFrame(r);
  }, [on]);
  if (!on) return null;
  return (
    <div className="absolute inset-0 transition-opacity duration-[1400ms] ease-out" style={{ opacity: shown ? 1 : 0 }}>
      <Gradient params={params} className={className} />
    </div>
  );
}

/** Nav bar gradient (node 30:7). */
export const NAV_GRADIENT: GradientParams = {
  density: 0.5,
  angle: 0,
  brightness: 1.05,
  speed: 0.4,
  color3: { r: 0.9725, g: 0.9922, b: 0.9804, a: 1 },
  color1: { r: 0.8667, g: 0.9529, b: 0.9137, a: 1 },
  grainOn: true,
  waveStrength: 0.1,
  color2: { r: 0.9137, g: 0.9647, b: 0.9412, a: 1 },
};

/** Hero shader (Figma 30:32, recoloured): deep mint at the top, light mint, a peach glow. */
export const HERO_GRADIENT: GradientParams = {
  density: 1.2,
  angle: 150,
  brightness: 1.08,
  speed: 0.3,
  color1: { r: 0.2471, g: 0.6588, b: 0.5255, a: 1 },
  color2: { r: 0.8118, g: 0.9373, b: 0.8824, a: 1 },
  color3: { r: 1, g: 0.851, b: 0.749, a: 1 },
  grainOn: false,
  waveStrength: 1.8,
};

/** The page background shader, "Fond animé continu · Hero → Footer" (node 100:2), recoloured mint, drawn over the mint CSS gradients. */
export const PAGE_GRADIENT: GradientParams = {
  density: 1.12,
  angle: 43,
  brightness: 1.14,
  speed: 0.26,
  color3: { r: 0.9569, g: 0.9843, b: 0.9686, a: 1 },
  color1: { r: 0.3647, g: 0.7843, b: 0.6275, a: 1 },
  grainOn: false,
  waveStrength: 1.5,
  color2: { r: 0.6588, g: 0.8902, b: 0.8, a: 1 },
};

/** Blue to pink button gradient used on the gallery buttons (30:55, 30:57). */
export const BUTTON_GRADIENT: GradientParams = {
  density: 1.3,
  angle: 50,
  brightness: 1.2,
  speed: 0.4,
  color3: { r: 0.816, g: 0.737, b: 0.882, a: 1 },
  color1: { r: 0, g: 0.067, b: 1, a: 1 },
  grainOn: true,
  waveStrength: 4,
  color2: { r: 0.859, g: 0.627, b: 0.855, a: 1 },
};
