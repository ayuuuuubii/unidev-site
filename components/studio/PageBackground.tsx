"use client";

import { useEffect, useSyncExternalStore } from "react";
import { HeroGradient } from "./HeroGradient";
import { getServerTweaks, getTweaks, subscribeTweaks, themeVars } from "./tweaks";

/** The shader gradient behind the whole page, and the page theme, following the live tweaks. */
export function PageBackground() {
  const { gradient, theme } = useSyncExternalStore(subscribeTweaks, getTweaks, getServerTweaks);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".st");
    if (!root) return;
    for (const [k, v] of Object.entries(themeVars(theme))) root.style.setProperty(k, String(v));
    root.dataset.floats = theme.floatingIcons ? "on" : "off";
    document.body.style.background = gradient.color3;
  }, [theme, gradient.color3]);

  return <HeroGradient settings={gradient} className="st-bg" />;
}
