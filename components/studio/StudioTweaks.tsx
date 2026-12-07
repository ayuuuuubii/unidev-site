"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getServerTweaks, getTweaks, resetTweaks, restoreTweaks, setTweaks, subscribeTweaks, type Tweaks } from "./tweaks";

/**
 * Dev-only live editor for the studio page's look (rendered only by `next dev`).
 * Changes show at once and survive reloads in this browser; "Copy" gives the values to paste into site-config.ts.
 */
type Num = { key: string; label: string; min: number; max: number; step: number };

const GRADIENT_NUMS: Num[] = [
  { key: "density", label: "Density", min: 0, max: 4, step: 0.1 },
  { key: "strength", label: "Strength", min: 0, max: 8, step: 0.1 },
  { key: "speed", label: "Speed", min: 0, max: 2, step: 0.05 },
  { key: "brightness", label: "Brightness", min: 0.5, max: 2, step: 0.05 },
  { key: "distance", label: "Camera distance", min: 1, max: 16, step: 0.1 },
  { key: "azimuth", label: "Camera azimuth", min: 0, max: 360, step: 1 },
  { key: "polar", label: "Camera polar", min: 0, max: 180, step: 1 },
];

function lum(hex: string) {
  const c = parseInt(hex.slice(1), 16);
  const ch = [c >> 16, (c >> 8) & 255, c & 255].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
function ratio(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

function snippet(t: Tweaks) {
  return `export const GRADIENT: GradientSettings = ${JSON.stringify(t.gradient, null, 2)};\n\nexport const THEME = ${JSON.stringify(t.theme, null, 2)};\n`;
}

export function StudioTweaks() {
  const t = useSyncExternalStore(subscribeTweaks, getTweaks, getServerTweaks);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => restoreTweaks(), []);

  const g = t.gradient;
  const th = t.theme;
  const onAccent = ratio("#ffffff", th.accent);
  const textOnWhite = ratio(th.text, "#ffffff");
  const mutedOnWhite = ratio(th.muted, "#ffffff");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet(t));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <div className="stw">
      <button type="button" className="stw-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {open ? "Close" : "Live edit"}
      </button>
      {open && (
        <div className="stw-panel" role="dialog" aria-label="Live edit">
          <p className="stw-note">Dev only. Changes show live and stay in this browser. Copy them into site-config.ts to keep them.</p>

          <h2>Gradient</h2>
          <div className="stw-colors">
            {(["color1", "color2", "color3"] as const).map((k) => (
              <label key={k}>
                <input type="color" value={g[k]} onChange={(e) => setTweaks({ gradient: { [k]: e.target.value } })} />
                <span>{g[k]}</span>
              </label>
            ))}
          </div>
          {GRADIENT_NUMS.map(({ key, label, min, max, step }) => {
            const v = g[key as keyof typeof g] as number;
            return (
              <label key={key} className="stw-range">
                <span>
                  {label} <b>{v}</b>
                </span>
                <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => setTweaks({ gradient: { [key]: Number(e.target.value) } })} />
              </label>
            );
          })}
          <label className="stw-check">
            <input type="checkbox" checked={g.grain} onChange={(e) => setTweaks({ gradient: { grain: e.target.checked } })} /> Grain
          </label>

          <h2>Page</h2>
          <div className="stw-colors">
            {(
              [
                ["accent", "Accent"],
                ["text", "Text"],
                ["muted", "Muted"],
                ["surface", "Cards"],
              ] as const
            ).map(([k, label]) => (
              <label key={k}>
                <input type="color" value={th[k]} onChange={(e) => setTweaks({ theme: { [k]: e.target.value } })} />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <label className="stw-range">
            <span>
              Sheet opacity <b>{th.sheetOpacity}</b>
            </span>
            <input type="range" min={0.6} max={1} step={0.01} value={th.sheetOpacity} onChange={(e) => setTweaks({ theme: { sheetOpacity: Number(e.target.value) } })} />
          </label>
          <label className="stw-range">
            <span>
              Corner radius <b>{th.radius}px</b>
            </span>
            <input type="range" min={0} max={48} step={1} value={th.radius} onChange={(e) => setTweaks({ theme: { radius: Number(e.target.value) } })} />
          </label>
          <label className="stw-check">
            <input type="checkbox" checked={th.floatingIcons} onChange={(e) => setTweaks({ theme: { floatingIcons: e.target.checked } })} /> Floating icons
          </label>

          <h2>Contrast</h2>
          <ul className="stw-checks">
            <li className={onAccent >= 4.5 ? "ok" : "bad"}>White on accent {onAccent.toFixed(1)}:1</li>
            <li className={textOnWhite >= 4.5 ? "ok" : "bad"}>Text on white {textOnWhite.toFixed(1)}:1</li>
            <li className={mutedOnWhite >= 4.5 ? "ok" : "bad"}>Muted on white {mutedOnWhite.toFixed(1)}:1</li>
            <li className={th.sheetOpacity >= 0.9 ? "ok" : "bad"}>Sheets {th.sheetOpacity >= 0.9 ? "readable" : "below 0.9: text may fail on the blue"}</li>
          </ul>

          <div className="stw-actions">
            <button type="button" onClick={copy}>
              {copied ? "Copied" : "Copy for site-config.ts"}
            </button>
            <button type="button" onClick={resetTweaks}>
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
