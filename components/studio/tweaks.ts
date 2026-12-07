import type { CSSProperties } from "react";
import type { GradientSettings } from "./gradients";
import { GRADIENT, THEME } from "./site-config";

/**
 * Live look of the studio page: starts from site-config.ts, and the dev-only tweak panel can change it in the
 * browser. Nothing here is saved to the site: the panel copies the result so it can be pasted into site-config.ts.
 */
export type Theme = typeof THEME;
export type Tweaks = { gradient: GradientSettings; theme: Theme };

const KEY = "studio-tweaks";
const initial: Tweaks = { gradient: GRADIENT, theme: THEME };
let state: Tweaks = initial;
const listeners = new Set<() => void>();

export const getTweaks = () => state;
export const getServerTweaks = () => initial;
export function subscribeTweaks(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setTweaks(next: { gradient?: Partial<GradientSettings>; theme?: Partial<Theme> }) {
  state = { gradient: { ...state.gradient, ...next.gradient }, theme: { ...state.theme, ...next.theme } };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  listeners.forEach((l) => l());
}
export function resetTweaks() {
  state = initial;
  try {
    localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}
/** Dev only: bring back the last tweaks after a reload. */
export function restoreTweaks() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Tweaks;
      state = { gradient: { ...initial.gradient, ...parsed.gradient }, theme: { ...initial.theme, ...parsed.theme } };
      listeners.forEach((l) => l());
    }
  } catch {}
}

/** The theme as the CSS variables studio.css reads. */
export function themeVars(t: Theme): CSSProperties {
  return {
    "--accent": t.accent,
    "--accent-soft": t.accentSoft,
    "--text": t.text,
    "--muted": t.muted,
    "--surface": t.surface,
    "--sheet-a": String(t.sheetOpacity),
    "--r-sheet": `${t.radius}px`,
    "--r-lg": `${Math.round(t.radius * 0.8)}px`,
    "--r-md": `${Math.round(t.radius * 0.5)}px`,
    "--r-sm": `${Math.round(t.radius * 0.36)}px`,
  } as CSSProperties;
}
