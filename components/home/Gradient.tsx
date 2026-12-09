"use client";

import { ShaderFill } from "@figma/expressive-components";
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

/** Nav bar gradient (node 30:7). */
export const NAV_GRADIENT: GradientParams = {
  density: 0.5,
  angle: 0,
  brightness: 1.05,
  speed: 0.4,
  color3: { r: 0.9804, g: 0.9725, b: 1, a: 1 },
  color1: { r: 0.9137, g: 0.8941, b: 0.9686, a: 1 },
  grainOn: true,
  waveStrength: 0.1,
  color2: { r: 0.898, g: 0.9255, b: 0.9804, a: 1 },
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
