import "server-only";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { IMG_PLACEHOLDER_CSS } from "./sanitize";

/*
 * Tailwind components (HyperUI, Flowbite, Tailwind uiverse) to scoped CSS for a Studio screen, which loads no
 * Tailwind runtime. Only class names are read: the official Tailwind compiler generates the CSS for them, under a
 * "tw:" prefix so nothing clashes with the screen's own classes. Colours are not frozen: palette and Flowbite theme
 * variables are remapped to the app's tokens (--primary, --ink, --surface...) on a .k-tw wrapper, with the original
 * values as fallbacks. Nothing from the component runs.
 */

const require = createRequire(import.meta.url);
type TW = { compile: (css: string, opts: { base: string; loadStylesheet: (id: string, base: string) => Promise<{ path: string; base: string; content: string }> }) => Promise<{ build: (c: string[]) => string }> };
let twDir = "";
function tailwind(): TW {
  const tw = require("tailwindcss") as TW;
  // Its stylesheets are read from disk; the bundler rewrites require.resolve, so locate them from the project root.
  if (!twDir) twDir = path.join(process.cwd(), "node_modules", "tailwindcss");
  return tw;
}

// Flowbite 3/4 semantic theme tokens (light defaults), so its utilities compile; each is then mapped to a token.
const FLOWBITE: Record<string, string> = {
  heading: "#111827", body: "#4b5563", "body-subtle": "#6b7280", "fg-brand": "#1447e6", "fg-brand-strong": "#193cb8", "fg-brand-subtle": "#dbeafe",
  "fg-disabled": "#9ca3af", "fg-danger": "#e7000b", "fg-danger-strong": "#c10007", "fg-success": "#00a63e", "fg-success-strong": "#008236",
  "fg-warning": "#d08700", "fg-yellow": "#d08700", brand: "#1447e6", "brand-strong": "#193cb8", "brand-medium": "#bedbff", "brand-soft": "#eff6ff",
  "brand-softer": "#eff6ff", "brand-subtle": "#dbeafe", "brand-light": "#bedbff", "neutral-primary": "#ffffff", "neutral-primary-soft": "#ffffff",
  "neutral-primary-medium": "#ffffff", "neutral-primary-strong": "#111827", "neutral-secondary": "#f9fafb", "neutral-secondary-soft": "#f9fafb",
  "neutral-secondary-medium": "#f3f4f6", "neutral-secondary-strong": "#e5e7eb", "neutral-tertiary": "#f3f4f6", "neutral-tertiary-soft": "#f3f4f6",
  "neutral-tertiary-medium": "#e5e7eb", "neutral-quaternary": "#e5e7eb", quaternary: "#e5e7eb", default: "#e5e7eb", "default-medium": "#d1d5db",
  "default-strong": "#9ca3af", buffer: "#ffffff", "buffer-medium": "#f3f4f6", dark: "#1f2937", "dark-strong": "#111827", light: "#f9fafb",
  danger: "#e7000b", "danger-soft": "#fef2f2", "danger-subtle": "#ffe2e2", "danger-medium": "#ffc9c9", "danger-strong": "#c10007",
  success: "#00a63e", "success-soft": "#f0fdf4", "success-subtle": "#dcfce7", "success-medium": "#b9f8cf", "success-strong": "#008236",
  warning: "#d08700", "warning-soft": "#fefce8", "warning-subtle": "#fef9c2", "warning-medium": "#fff085", "warning-strong": "#a65f00",
};

const mix = (a: string, pct: number, b: string) => `color-mix(in oklab,${a} ${pct}%,${b})`;
const P = "var(--primary,#4f46e5)", INK = "var(--ink,#111827)", MUT = "var(--muted,#6b7280)", SURF = "var(--surface,#fff)", LINE = "var(--line,#e5e7eb)";

function flowbiteMap(token: string): string | null {
  if (/^(fg-)?brand(-strong)?$/.test(token)) return token.endsWith("strong") ? mix(P, 82, INK) : P;
  if (/brand-(medium|light)$/.test(token)) return mix(P, 35, SURF);
  if (/brand-(soft|softer|subtle)$/.test(token)) return mix(P, 12, SURF);
  if (token === "heading" || token === "dark-strong" || token === "neutral-primary-strong") return INK;
  if (token === "dark") return mix(INK, 90, SURF);
  if (token === "body" || token === "body-subtle") return MUT;
  if (token === "fg-disabled") return mix(MUT, 55, SURF);
  if (/^neutral-primary/.test(token) || token === "buffer" || token === "light") return SURF;
  if (/^neutral-secondary/.test(token) || token === "buffer-medium") return mix(INK, token.endsWith("strong") ? 10 : token.endsWith("medium") ? 6 : 3, SURF);
  if (/^neutral-tertiary/.test(token)) return mix(INK, token.endsWith("medium") ? 10 : 6, SURF);
  if (token === "neutral-quaternary" || token === "quaternary") return mix(INK, 14, SURF);
  if (token === "default" || token === "default-medium") return LINE;
  if (token === "default-strong") return mix(INK, 30, SURF);
  return null; // status colours keep their meaning
}

const GRAYS = ["slate", "gray", "zinc", "neutral", "stone"];
const HUES = ["red", "orange", "amber", "yellow", "lime", "green", "emerald", "teal", "cyan", "sky", "blue", "indigo", "violet", "purple", "fuchsia", "pink", "rose"];
const SHADES = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];

function accentShade(s: string) {
  const n = Number(s);
  if (n <= 50) return mix(P, 8, SURF);
  if (n <= 100) return mix(P, 14, SURF);
  if (n <= 200) return mix(P, 24, SURF);
  if (n <= 300) return mix(P, 42, SURF);
  if (n <= 400) return mix(P, 72, SURF);
  if (n <= 600) return P;
  if (n <= 700) return mix(P, 84, INK);
  if (n <= 800) return mix(P, 70, INK);
  return mix(P, 55, INK);
}
function grayShade(s: string) {
  const n = Number(s);
  if (n <= 50) return mix(INK, 3, SURF);
  if (n <= 100) return mix(INK, 6, SURF);
  if (n <= 200) return LINE;
  if (n <= 300) return mix(INK, 22, SURF);
  if (n <= 400) return mix(MUT, 75, SURF);
  if (n <= 500) return MUT;
  if (n <= 600) return mix(MUT, 65, INK);
  if (n <= 700) return mix(INK, 80, MUT);
  if (n <= 800) return mix(INK, 92, SURF);
  return INK;
}

// Tailwind v3 names that v4 dropped or renamed (Flowbite and older uiverse snippets still use some).
const RENAMES: Record<string, string> = {
  "flex-shrink-0": "shrink-0", "flex-shrink": "shrink", "flex-grow": "grow", "flex-grow-0": "grow-0", "overflow-ellipsis": "text-ellipsis",
  "decoration-slice": "box-decoration-slice", "decoration-clone": "box-decoration-clone", "shadow-sm": "shadow-xs", "rounded-sm": "rounded-xs",
};

// Tailwind's preflight, scoped to the component and at zero specificity so every utility still wins.
const PREFLIGHT = [
  ":where(.k-tw),:where(.k-tw) *,:where(.k-tw) ::before,:where(.k-tw) ::after{box-sizing:border-box;border:0 solid;margin:0;padding:0}",
  ":where(.k-tw){line-height:1.5;font-family:var(--font-text,inherit);color:var(--ink,inherit)}",
  ":where(.k-tw) :where(h1,h2,h3,h4,h5,h6){font-size:inherit;font-weight:inherit}",
  ":where(.k-tw) :where(a){color:inherit;text-decoration:inherit}",
  ":where(.k-tw) :where(ol,ul,menu){list-style:none}",
  ":where(.k-tw) :where(b,strong){font-weight:bolder}",
  ":where(.k-tw) :where(svg,span[data-k-img]){display:block;vertical-align:middle}",
  ":where(.k-tw) :where(button,input,select,optgroup,textarea){font:inherit;color:inherit;letter-spacing:inherit;background-color:transparent;border-radius:0}",
  ":where(.k-tw) :where(button,[role=button]){cursor:pointer}",
  ":where(.k-tw) :where(table){border-collapse:collapse;text-indent:0;border-color:inherit}",
  ":where(.k-tw) :where(hr){height:0;color:inherit;border-top-width:1px}",
  ":where(.k-tw) ::placeholder{opacity:1;color:color-mix(in oklab,currentColor 50%,transparent)}",
  ":where(.k-tw) [hidden]:where(:not([hidden=until-found])){display:none!important}",
].join("");

export type Converted = { html: string; css: string; unknown: string[]; total: number; accent: string | null };

const escapeClass = (s: string) => s.replace(/[^a-zA-Z0-9_-]/g, (c) => `\\${c}`);

/** Converts a (sanitized) Tailwind snippet. Returns prefixed markup wrapped in .k-tw and its scoped CSS. */
export async function tailwindToScoped(html: string, opts: { flowbite?: boolean } = {}): Promise<Converted> {
  const counts = new Map<string, number>();
  const seen = new Set<string>();
  const rewritten = html.replace(/(\sclass\s*=\s*)("([^"]*)"|'([^']*)')/gi, (_m, pre: string, _q: string, a?: string, b?: string) => {
    const list = (a ?? b ?? "").split(/\s+/).filter(Boolean).flatMap((raw) => {
      if (/(^|:)dark:/.test(raw) || raw.startsWith("dark:")) return []; // the app decides light or dark, not the OS
      if (/^(bg|text|border|placeholder|divide|ring)-opacity-/.test(raw.replace(/^([a-z-]+:)+/, ""))) return [];
      const variants = raw.match(/^([a-z0-9@[\]&_*>=+~.-]+:)*/i)?.[0] ?? "";
      let base = raw.slice(variants.length);
      const bang = base.startsWith("!") ? "!" : "";
      if (bang) base = base.slice(1);
      base = RENAMES[base] ?? base;
      const fam = base.match(/^(?:bg|text|border|ring|from|via|to|fill|stroke|outline|divide|shadow|decoration|accent|caret)-([a-z]+)-\d{2,3}/)?.[1];
      if (fam && HUES.includes(fam)) counts.set(fam, (counts.get(fam) ?? 0) + 1);
      const cls = `tw:${variants}${base}${bang}`;
      seen.add(cls);
      return [cls];
    });
    return `${pre}"${list.join(" ")}"`;
  });

  const tw = tailwind();
  const themeExtra = opts.flowbite
    ? `@theme reference { ${Object.entries(FLOWBITE).map(([k, v]) => `--color-${k}: ${v};`).join(" ")} --radius-base: 0.75rem; --shadow-xs: 0 1px 2px 0 rgb(0 0 0 / 0.05); }`
    : "";
  const compiler = await tw.compile(
    `@import "tailwindcss/theme.css" prefix(tw) theme(reference); ${themeExtra} @import "tailwindcss/utilities.css" prefix(tw);`,
    {
      base: twDir,
      loadStylesheet: async (id) => {
        const file = id.replace(/^tailwindcss\/?/, "") || "index.css";
        if (!/^[a-z-]+\.css$/.test(file)) throw new Error(`Unexpected stylesheet ${id}`);
        const full = path.join(process.cwd(), "node_modules", "tailwindcss", file);
        return { path: full, base: path.dirname(full), content: readFileSync(full, "utf8") };
      },
    },
  );
  const candidates = [...seen];
  let css = compiler.build(candidates);
  const unknown = candidates.filter((c) => !css.includes(`.${escapeClass(c)}`)).map((c) => c.slice(3));

  // Token adapter: the most used hue becomes --primary, greys follow --ink/--muted/--line/--surface.
  const accent = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const vars: string[] = [`--tw-color-white:${SURF}`, "--tw-radius-base:var(--radius,0.75rem)", `--tw-font-sans:var(--font-text,inherit)`];
  for (const g of GRAYS) for (const s of SHADES) vars.push(`--tw-color-${g}-${s}:${grayShade(s)}`);
  if (accent) for (const s of SHADES) vars.push(`--tw-color-${accent}-${s}:${accentShade(s)}`);
  if (opts.flowbite) for (const k of Object.keys(FLOWBITE)) { const v = flowbiteMap(k); if (v) vars.push(`--tw-color-${k}:${v}`); }
  // Keep only the variables the generated CSS reads.
  const used = vars.filter((v) => css.includes(`var(${v.slice(0, v.indexOf(":"))}`));
  css = `.k-tw{${used.join(";")}}\n${PREFLIGHT}\n${css}${/data-k-img/.test(rewritten) ? `\n${IMG_PLACEHOLDER_CSS}` : ""}`;
  css = minify(css);
  return { html: `<div class="k-tw">\n${rewritten}\n</div>`, css, unknown, total: candidates.length, accent };
}

/** Small safe minifier (no native dependency): drops comments and collapses whitespace. */
function minify(css: string) {
  return css.replace(/\/\*(?!!)[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/\s*([{};,>])\s*/g, "$1").replace(/;}/g, "}").trim();
}
