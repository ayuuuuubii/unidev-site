/**
 * Component quality scoring for the AI assistant. Pure and deterministic: the same code always gets the same score.
 *
 * Five dimensions, 0 to 100 each, averaged into the score:
 * - responsive: fluid sizes, no fixed widths wider than a phone, layout with flex/grid;
 * - accessibility: names on controls, focus styles, labels, reduced motion, readable sizes;
 * - code: size, specificity (ids, !important), leaking selectors, inline styles;
 * - adaptability: how easily it takes an app's tokens (few hard-coded colours and fonts, variables, currentColor);
 * - consistency: a calm, coherent visual language (few radii, shadows, sizes; no rainbow or neon overload).
 * Penalties: placeholder text ("Click me", lorem ipsum), hover-only content, demo-only sizes.
 * A style signature (dark, radius, shadow, effects, density) is extracted for ranking against a design system.
 */

export type Kind = "css" | "tailwind" | "react" | "vue";
export type Dims = { responsive: number; accessibility: number; code: number; adaptability: number; consistency: number };
export type Style = {
  dark: boolean;
  radius: "sharp" | "soft" | "round" | "pill";
  shadow: "none" | "soft" | "hard" | "neu" | "glow";
  effects: string[];
  density: "compact" | "regular" | "airy";
  colors: number;
};
export type Assessment = { score: number; dims: Dims; flags: string[]; style: Style };

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

const PLACEHOLDER = /\b(lorem ipsum|dolor sit amet|click me|hover me|hover over me|press me|button text|your text|text here|type here|write here|enter your text|uiverse|cool card|card title|title here|description here|some text|placeholder text|hello world)\b/i;

function hexes(s: string) {
  return new Set((s.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|oklch\([^)]*\)/gi) ?? []).map((c) => c.toLowerCase().replace(/\s+/g, "")));
}

function luminance(hex: string) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** Tailwind class list of a snippet (variants kept). */
export function twClasses(html: string) {
  return (html.match(/\sclass(?:Name)?\s*=\s*("[^"]*"|'[^']*'|`[^`]*`)/g) ?? []).flatMap((m) => m.replace(/^[^=]*=\s*./, "").slice(0, -1).split(/\s+/)).filter(Boolean);
}

function styleOf(kind: Kind, html: string, css: string, classes: string[]): Style {
  const effects = new Set<string>();
  let dark = false;
  let radius: Style["radius"] = "soft";
  let shadow: Style["shadow"] = "none";
  let density: Style["density"] = "regular";
  let colors = 0;
  if (kind === "css") {
    const bg = css.match(/background(?:-color)?\s*:\s*(#[0-9a-f]{3,6})\b/i)?.[1];
    const lum = bg ? luminance(bg) : null;
    dark = lum !== null && lum < 0.3;
    const radii = [...css.matchAll(/border-radius\s*:\s*([\d.]+)(px|rem|em|%)/gi)].map((m) => (m[2] === "rem" || m[2] === "em" ? Number(m[1]) * 16 : m[2] === "%" ? (Number(m[1]) >= 50 ? 999 : Number(m[1])) : Number(m[1])));
    const r = radii.length ? Math.max(...radii) : 4;
    radius = r <= 2 ? "sharp" : r <= 10 ? "soft" : r < 40 ? "round" : "pill";
    const shadows = [...css.matchAll(/box-shadow\s*:\s*([^;}]+)/gi)].map((m) => m[1]!);
    if (shadows.some((s) => /inset/.test(s) && /-\d/.test(s)) || shadows.some((s) => (s.match(/,/g) ?? []).length >= 1 && /-\d+px\s+-\d+px/.test(s))) shadow = "neu";
    else if (shadows.some((s) => /\b\d+px\s+\d+px\s+0(px)?\b/.test(s) && !/blur/.test(s))) shadow = "hard";
    else if (shadows.some((s) => /(rgba?\((?!0,\s*0,\s*0)[^)]*\)|#[0-9a-f]{3,6})/i.test(s) && /\b(1[5-9]|[2-9]\d)px/.test(s))) shadow = "glow";
    else if (shadows.length) shadow = "soft";
    if (/gradient\(/i.test(css)) effects.add("gradient");
    if (/backdrop-filter/i.test(css)) effects.add("glass");
    if (/perspective|rotate[XY]|preserve-3d/i.test(css)) effects.add("3d");
    if (/@keyframes|animation\s*:/i.test(css)) effects.add("animated");
    if (/text-transform\s*:\s*uppercase/i.test(css)) effects.add("uppercase");
    if (/text-shadow|drop-shadow/i.test(css)) effects.add("glow-text");
    const pads = [...css.matchAll(/padding\s*:\s*([\d.]+)(px|rem|em)/gi)].map((m) => (m[2] === "px" ? Number(m[1]) : Number(m[1]) * 16));
    const pad = pads.length ? pads.reduce((a, b) => a + b, 0) / pads.length : 12;
    density = pad < 8 ? "compact" : pad > 20 ? "airy" : "regular";
    colors = hexes(css).size;
  } else {
    const base = classes.map((c) => c.replace(/^([a-z0-9[\]-]+:)+/i, ""));
    dark = base.some((c) => /^bg-(gray|slate|zinc|neutral|stone)-(8|9)\d\d$|^bg-black$|^bg-neutral-primary-strong$|^bg-dark/.test(c)) && !base.some((c) => /^bg-white$/.test(c));
    const r = base.filter((c) => c.startsWith("rounded"));
    radius = r.some((c) => /rounded(-[a-z]+)?-full/.test(c)) ? "pill" : r.some((c) => /-(2xl|3xl|xl)$/.test(c)) ? "round" : r.some((c) => /rounded(-[a-z]+)?-(none|xs)$/.test(c)) && !r.some((c) => /-(sm|md|lg|base)$|^rounded$/.test(c)) ? "sharp" : r.length ? "soft" : "sharp";
    shadow = base.some((c) => /^shadow-\[\d+px_\d+px_0/.test(c)) ? "hard" : base.some((c) => /^shadow-(lg|xl|2xl)$/.test(c)) && base.some((c) => /^shadow-[a-z]+-\d00/.test(c)) ? "glow" : base.some((c) => /^shadow/.test(c) && c !== "shadow-none") ? "soft" : "none";
    if (base.some((c) => /^bg-(gradient|linear|radial|conic)/.test(c))) effects.add("gradient");
    if (base.some((c) => /^backdrop-blur/.test(c))) effects.add("glass");
    if (base.some((c) => /^animate-/.test(c))) effects.add("animated");
    if (base.includes("uppercase")) effects.add("uppercase");
    const pads = base.map((c) => c.match(/^p[xy]?-(\d+(?:\.5)?)$/)?.[1]).filter(Boolean).map(Number);
    const pad = pads.length ? (pads.reduce((a, b) => a + b, 0) / pads.length) * 4 : 12;
    density = pad < 8 ? "compact" : pad > 20 ? "airy" : "regular";
    colors = new Set(base.map((c) => c.match(/^(?:bg|text|border|ring|from|to|via|fill|stroke)-([a-z]+)-\d{2,3}/)?.[1]).filter(Boolean)).size;
  }
  if (/<svg\b/i.test(html)) effects.add("svg");
  return { dark, radius, shadow, effects: [...effects], density, colors };
}

/** Scores one component. `html`/`css` are the screen-ready code (for Tailwind: the original markup and no css). */
export function assess(input: { kind: Kind; html?: string; css?: string; code?: string; title?: string }): Assessment {
  const kind = input.kind;
  const html = input.html ?? "";
  const css = input.css ?? "";
  const code = input.code ?? "";
  const text = kind === "react" || kind === "vue" ? code : html;
  const classes = kind === "css" ? [] : twClasses(text);
  const base = classes.map((c) => c.replace(/^([a-z0-9[\]&_:-]+:)+/i, ""));
  const flags = new Set<string>();
  const all = `${text}\n${css}`;

  // Responsive
  let responsive = 80;
  const fixedW = kind === "css"
    ? [...css.matchAll(/(?:^|[;{\s])(?:min-)?width\s*:\s*(\d+)px/gi)].map((m) => Number(m[1]))
    : base.map((c) => Number(c.match(/^(?:min-)?w-\[(\d+)px\]$/)?.[1] ?? (c.match(/^(?:min-)?w-(\d+)$/)?.[1] ? Number(c.match(/^(?:min-)?w-(\d+)$/)![1]) * 4 : 0)));
  const widest = Math.max(0, ...fixedW);
  if (widest > 390) { responsive -= 45; flags.add("fixed-size"); } else if (widest > 320) { responsive -= 20; flags.add("wide-fixed-width"); }
  const fixedH = kind === "css" ? [...css.matchAll(/(?:^|[;{\s])height\s*:\s*(\d+)px/gi)].map((m) => Number(m[1])) : base.map((c) => Number(c.match(/^h-\[(\d+)px\]$/)?.[1] ?? 0));
  if (Math.max(0, ...fixedH) > 420) { responsive -= 20; flags.add("fixed-height"); }
  if (kind === "css") {
    if (/display\s*:\s*(flex|grid|inline-flex)/i.test(css)) responsive += 10;
    if (/max-width|min\(|clamp\(|%|\d(rem|em)\b/i.test(css)) responsive += 10;
    if ((css.match(/position\s*:\s*absolute/gi) ?? []).length > 6) responsive -= 15;
  } else {
    if (base.some((c) => /^(flex|grid|inline-flex)$/.test(c))) responsive += 10;
    if (classes.some((c) => /^(sm|md|lg):/.test(c))) responsive += 10;
    if (base.some((c) => /^(w-full|max-w-|min-w-0|flex-1|basis-)/.test(c))) responsive += 5;
  }

  // Accessibility
  let a11y = 70;
  const buttons = [...text.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)];
  const unnamed = buttons.filter(([, attrs, inner]) => !/aria-label|aria-labelledby|title=/.test(attrs!) && !inner!.replace(/<[^>]+>/g, "").trim()).length;
  if (unnamed) { a11y -= Math.min(30, unnamed * 12); flags.add("unnamed-buttons"); }
  const inputs = (text.match(/<input\b(?![^>]*type=["'](?:hidden|submit|button)["'])[^>]*>/gi) ?? []);
  const labelled = /<label\b|aria-label|aria-labelledby/.test(text);
  if (inputs.length && !labelled) { a11y -= 20; flags.add("inputs-without-labels"); }
  const hasFocus = kind === "css" ? /:focus/.test(css) : classes.some((c) => /(^|:)focus(-visible|-within)?:/.test(c)) || /focus-visible|focus:/.test(code);
  const interactive = buttons.length + inputs.length + (text.match(/<a\b/gi) ?? []).length + (text.match(/<select\b/gi) ?? []).length;
  if (interactive && hasFocus) a11y += 15;
  if (interactive && !hasFocus) { a11y -= 10; flags.add("no-focus-style"); }
  if (kind === "css" && /outline\s*:\s*(none|0)\b/i.test(css) && !/:focus-visible|:focus[^{]*\{[^}]*(outline|box-shadow)/i.test(css)) { a11y -= 15; flags.add("outline-removed"); }
  if (/\b(aria-[a-z]+|role=|sr-only)\b/.test(all)) a11y += 10;
  if (/<div\b[^>]*class=[^>]*\b(btn|button)\b/i.test(text) && !/role=["']button/.test(text)) { a11y -= 10; flags.add("div-as-button"); }
  const tiny = kind === "css" ? [...css.matchAll(/font-size\s*:\s*(\d+(?:\.\d+)?)px/gi)].some((m) => Number(m[1]) < 11) : base.some((c) => /^text-\[(\d|10)px\]$/.test(c));
  if (tiny) { a11y -= 10; flags.add("tiny-text"); }
  const animated = /@keyframes|animation\s*:|animate-|motion\.|framer-motion/.test(all);
  if (animated && /prefers-reduced-motion|motion-reduce|motion-safe/.test(all)) a11y += 5;
  const hoverReveal = kind === "css" && /:hover[^{]*\{[^}]*(opacity\s*:\s*1|visibility\s*:\s*visible|display\s*:\s*(block|flex))/i.test(css);
  if (hoverReveal) { a11y -= 10; flags.add("hover-only-content"); }

  // Code quality
  let quality = 80;
  const size = all.length;
  if (size > 20000) { quality -= 25; flags.add("very-large"); } else if (size > 9000) quality -= 10;
  if (size < 180) { quality -= 25; flags.add("trivial"); }
  const important = (css.match(/!important/g) ?? []).length + base.filter((c) => c.startsWith("!") || c.endsWith("!")).length;
  if (important > 3) { quality -= 10; flags.add("important-overuse"); }
  if (kind === "css") {
    if (/(^|[\s,}])#[a-z][\w-]*\s*[{,:.]/i.test(css)) { quality -= 10; flags.add("id-selectors"); }
    if (/(^|[\s,}])(html|body|:root|\*)\s*[,{]/.test(css)) { quality -= 30; flags.add("global-selectors"); }
    if (/(^|})\s*(button|input|a|p|div|span|label|form|ul|li|h[1-6]|svg|select|textarea|section|img)([:\s,{>+~[]|::)/m.test(css)) { quality -= 20; flags.add("element-selectors"); }
    if (/@import|url\(\s*['"]?(?:https?:)?\/\//i.test(css)) { quality -= 30; flags.add("external-assets"); }
  } else {
    const arbitrary = base.filter((c) => /\[[^\]]+\]/.test(c)).length;
    if (arbitrary > 8) { quality -= 10; flags.add("many-arbitrary-values"); }
  }
  if ((text.match(/\sstyle\s*=/gi) ?? []).length > 3) { quality -= 10; flags.add("inline-styles"); }
  if (kind === "react" || kind === "vue") {
    if (/from ["'](three|@react-three|gsap|lottie|chart\.js|recharts|d3|mapbox|leaflet)/.test(code)) { quality -= 10; flags.add("heavy-dependencies"); }
    if (/from ["'](motion|framer-motion|motion\/react)/.test(code)) flags.add("uses-motion-library");
  }

  // Adaptability
  let adapt = 75;
  if (kind === "css") {
    const n = hexes(css).size;
    adapt -= Math.max(0, n - 4) * 4;
    if (/var\(--/.test(css)) adapt += 10;
    if (/currentColor/i.test(css)) adapt += 5;
    if (/font-family\s*:/i.test(css)) { adapt -= 8; flags.add("hardcoded-font"); }
    if (n > 10) flags.add("many-colors");
  } else {
    const fixedColors = base.filter((c) => /\[#[0-9a-f]{3,8}\]/i.test(c)).length;
    adapt -= fixedColors * 4;
    if (fixedColors > 3) flags.add("hardcoded-colors");
    if (base.some((c) => /^font-\[/.test(c))) { adapt -= 8; flags.add("hardcoded-font"); }
    adapt += 10; // palette utilities are remapped to the app's tokens automatically
  }

  // Consistency
  let consistency = 80;
  const st = styleOf(kind, text, css, classes);
  if (kind === "css") {
    const radii = new Set([...css.matchAll(/border-radius\s*:\s*([^;}]+)/gi)].map((m) => m[1]!.trim()));
    if (radii.size > 4) consistency -= 10;
    const sizes = new Set([...css.matchAll(/font-size\s*:\s*([^;}]+)/gi)].map((m) => m[1]!.trim()));
    if (sizes.size > 5) consistency -= 10;
  }
  if (/linear-gradient\([^)]*(red|#f00|#ff0000)[^)]*(orange|yellow)[^)]*(green|blue)/i.test(css) || st.colors > (kind === "css" ? 12 : 5)) { consistency -= 20; flags.add("rainbow"); }
  if (st.shadow === "glow" && st.effects.includes("glow-text")) { consistency -= 10; flags.add("neon"); }
  if (st.effects.length > 4) consistency -= 10;

  // Penalties
  let penalty = 0;
  if (/lorem ipsum|dolor sit amet/i.test(all)) { penalty += 12; flags.add("lorem-ipsum"); }
  else if (PLACEHOLDER.test(text.replace(/<[^>]+>/g, " ")) || PLACEHOLDER.test(input.title ?? "")) { penalty += 6; flags.add("placeholder-text"); }

  const dims: Dims = { responsive: clamp(responsive), accessibility: clamp(a11y), code: clamp(quality), adaptability: clamp(adapt), consistency: clamp(consistency) };
  const score = clamp((dims.responsive + dims.accessibility + dims.code + dims.adaptability + dims.consistency) / 5 - penalty);
  return { score, dims, flags: [...flags], style: st };
}

/** Flags that make code unusable as-is in a screen (it may still be used as a reference). */
export const BLOCKING = new Set(["global-selectors", "external-assets", "element-selectors", "fixed-size", "trivial", "very-large"]);
