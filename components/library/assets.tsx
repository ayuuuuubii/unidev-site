"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { CollectionButton, CopyButton, download, FavoriteButton } from "./client";

/**
 * Asset browsers. Icons are drawn as <img> data URLs, so an icon's SVG can never run code in the page.
 * Fonts load from the official Fontsource CDN (jsDelivr). Colors are computed locally.
 */

type Icon = { prefix: string; name: string; body: string; width: number; height: number };
type SetInfo = { name: string; license: string | null; license_url: string | null; author: string | null };

export function svgOf(icon: Icon, size: number, color?: string) {
  const body = color ? icon.body.replace(/currentColor/g, color) : icon.body;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${icon.width} ${icon.height}">${body}</svg>`;
}
const dataUrl = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export function IconBrowser({ icons, sets }: { icons: Icon[]; sets: Record<string, SetInfo> }) {
  const [sel, setSel] = useState<Icon | null>(icons[0] ?? null);
  const [color, setColor] = useState("#0e0e12");
  const [size, setSize] = useState(48);
  const [tab, setTab] = useState<"svg" | "react" | "vue" | "html">("svg");
  const id = sel ? `${sel.prefix}:${sel.name}` : "";
  const usage = sel ? {
    svg: svgOf(sel, size, color),
    react: `// npm install @iconify/react\nimport { Icon } from "@iconify/react";\n\n<Icon icon="${id}" width={${size}} height={${size}} color="${color}" />`,
    vue: `<!-- npm install @iconify/vue -->\n<script setup>\nimport { Icon } from "@iconify/vue";\n</script>\n\n<template>\n  <Icon icon="${id}" width="${size}" height="${size}" color="${color}" />\n</template>`,
    html: `<script src="https://code.iconify.design/iconify-icon/2.3.0/iconify-icon.min.js"></script>\n<iconify-icon icon="${id}" width="${size}" height="${size}" style="color: ${color}"></iconify-icon>`,
  } : null;
  const info = sel ? sets[sel.prefix] : null;
  return (
    <div className="lib-assets">
      <ul className="lib-icon-grid" aria-label="Icons">
        {icons.map((i) => (
          <li key={`${i.prefix}:${i.name}`}>
            <button type="button" aria-pressed={sel?.prefix === i.prefix && sel?.name === i.name} onClick={() => setSel(i)} title={`${i.prefix}:${i.name}`}>
              <img src={dataUrl(svgOf(i, 28, "#0e0e12"))} alt="" width={28} height={28} loading="lazy" />
              <span>{i.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {sel && usage && (
        <aside className="lib-asset-panel" aria-label="Selected icon">
          <div className="lib-icon-big"><img src={dataUrl(svgOf(sel, Math.min(size, 160), color))} alt={sel.name} width={Math.min(size, 160)} height={Math.min(size, 160)} /></div>
          <h2 className="mk-h3">{sel.name}</h2>
          <p className="lib-muted">{info?.name ?? sel.prefix} · {info?.license ?? "License: see set"}{info?.author ? ` · ${info.author}` : ""}</p>
          <div className="lib-row">
            <label className="lib-field">Color <input type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label>
            <label className="lib-field">Size <input type="range" min={16} max={160} value={size} onChange={(e) => setSize(Number(e.target.value))} /> <output>{size}px</output></label>
          </div>
          <div className="lib-seg lib-seg-text" role="tablist" aria-label="Code">
            {(["svg", "react", "vue", "html"] as const).map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t === "svg" ? "SVG" : t === "html" ? "HTML" : t[0]!.toUpperCase() + t.slice(1)}</button>)}
          </div>
          <pre className="lib-snippet"><code>{usage[tab]}</code></pre>
          <div className="lib-row">
            <CopyButton text={usage[tab]} label={tab === "svg" ? "Copy SVG" : "Copy code"} />
            <button type="button" className="lib-mini" onClick={() => download(`${sel.name}.svg`, svgOf(sel, size, color), "image/svg+xml")}><Download aria-hidden="true" /> Download SVG</button>
            <FavoriteButton kind="icon" item={id} />
            <CollectionButton kind="icon" item={id} />
          </div>
          {info?.license_url && <a className="mk-link lib-small" href={info.license_url} target="_blank" rel="noopener noreferrer">Icon set license</a>}
        </aside>
      )}
    </div>
  );
}

type Font = { id: string; family: string; category: string | null; weights: number[]; styles: string[]; subsets: string[]; variable: boolean; license: string | null; def_subset: string | null };

export function FontBrowser({ fonts }: { fonts: Font[] }) {
  const [text, setText] = useState("The quick brown fox jumps over the lazy dog");
  const [size, setSize] = useState(32);
  const [weight, setWeight] = useState(400);
  return (
    <div className="lib-fonts">
      <div className="lib-row lib-font-controls">
        <label className="lib-field lib-grow">Preview text <input value={text} maxLength={120} onChange={(e) => setText(e.target.value)} /></label>
        <label className="lib-field">Size <input type="range" min={12} max={96} value={size} onChange={(e) => setSize(Number(e.target.value))} /> <output>{size}px</output></label>
        <label className="lib-field">Weight
          <select value={weight} onChange={(e) => setWeight(Number(e.target.value))}>
            {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((w) => <option key={w} value={w}>{w}</option>)}
          </select>
        </label>
      </div>
      <ul className="lib-font-list">
        {fonts.map((f) => {
          const w = f.weights.includes(weight) ? weight : f.weights.reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a), f.weights[0] ?? 400);
          const css = `https://cdn.jsdelivr.net/npm/@fontsource/${f.id}/${w}.css`;
          return (
            <li key={f.id} className="lib-font">
              <link rel="stylesheet" href={css} precedence="default" />
              <div className="lib-font-head">
                <h3>{f.family}</h3>
                <span className="lib-muted">{f.category} · {f.weights.length} weights{f.variable ? " · variable" : ""} · {f.license ?? "license n/a"}</span>
              </div>
              <p className="lib-font-sample" style={{ fontFamily: `"${f.family}", system-ui`, fontSize: size, fontWeight: w }}>{text || f.family}</p>
              <div className="lib-row">
                <CopyButton text={`npm install @fontsource/${f.id}`} label="Copy install" />
                <CopyButton text={`import "@fontsource/${f.id}/${w}.css";`} label="Copy import" />
                <CopyButton text={`@import url("${css}");\nfont-family: "${f.family}", ${f.category === "serif" ? "serif" : f.category === "monospace" ? "monospace" : "sans-serif"};`} label="Copy CSS" />
                <FavoriteButton kind="font" item={f.id} />
                <CollectionButton kind="font" item={f.id} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type Color = { name: string; hex: string };
function rgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
}
function hsl(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
}
function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

export function ColorBrowser({ colors }: { colors: Color[] }) {
  const [sel, setSel] = useState<Color | null>(colors[0] ?? null);
  const [other, setOther] = useState("#ffffff");
  const formats = useMemo(() => (sel ? { HEX: sel.hex, RGB: `rgb(${rgb(sel.hex).join(" ")})`, HSL: hsl(sel.hex) } : null), [sel]);
  const ratio = sel ? contrast(sel.hex, other) : 0;
  return (
    <div className="lib-assets">
      <ul className="lib-swatches" aria-label="Colors">
        {colors.map((c) => (
          <li key={c.name}>
            <button type="button" aria-pressed={sel?.name === c.name} onClick={() => setSel(c)}>
              <span className="lib-swatch" style={{ background: c.hex }} />
              <b>{c.name}</b>
              <small>{c.hex}</small>
            </button>
          </li>
        ))}
      </ul>
      {sel && formats && (
        <aside className="lib-asset-panel" aria-label="Selected color">
          <div className="lib-color-big" style={{ background: sel.hex, color: contrast(sel.hex, "#000000") > contrast(sel.hex, "#ffffff") ? "#000" : "#fff" }}>{sel.name}</div>
          {Object.entries(formats).map(([k, v]) => (
            <div key={k} className="lib-row lib-format"><span>{k}</span><code>{v}</code><CopyButton text={v} label="Copy" /></div>
          ))}
          <h3 className="lib-sub">Contrast checker</h3>
          <div className="lib-row">
            <label className="lib-field">Against <input type="color" value={other} onChange={(e) => setOther(e.target.value)} /></label>
            <strong className="lib-ratio">{ratio.toFixed(2)}:1</strong>
          </div>
          <p className="lib-contrast" style={{ background: other, color: sel.hex }}>Sample text in {sel.name}</p>
          <ul className="lib-checks">
            <li data-ok={ratio >= 4.5}>AA normal text (4.5:1) {ratio >= 4.5 ? "passes" : "fails"}</li>
            <li data-ok={ratio >= 3}>AA large text (3:1) {ratio >= 3 ? "passes" : "fails"}</li>
            <li data-ok={ratio >= 7}>AAA normal text (7:1) {ratio >= 7 ? "passes" : "fails"}</li>
          </ul>
          <div className="lib-row"><FavoriteButton kind="color" item={sel.name} /><CollectionButton kind="color" item={sel.name} /></div>
        </aside>
      )}
    </div>
  );
}
