/**
 * LOOP engine, design. Picks the look of an app by rules: a palette (checked for contrast), a font pairing, a
 * layout style and a corner shape. A seed from the idea and the customer keeps two apps for the same idea apart.
 */
import type { Kind } from "./content";

export type Tokens = { bg: string; surface: string; ink: string; muted: string; primary: string; onPrimary: string; accent: string; line: string; displayFont: string; textFont: string; radius: number };
export type Style = "cards" | "editorial" | "bento";
export type Look = { tokens: Tokens; style: Style; dark: boolean; palette: string; fonts: string; seed: number };

type Palette = { name: string; kinds: Kind[]; bg: string; surface: string; ink: string; muted: string; primary: string; onPrimary: string; accent: string; line: string };

const PALETTES: Palette[] = [
  { name: "Clay and cream", kinds: ["food", "shop", "booking"], bg: "#FBF6EF", surface: "#FFFFFF", ink: "#2A1F17", muted: "#6E5E50", primary: "#B9461F", onPrimary: "#FFFFFF", accent: "#F2C14E", line: "#EADFD2" },
  { name: "Tomato on ink", kinds: ["food"], bg: "#14120F", surface: "#211E1A", ink: "#F6F0E8", muted: "#B3A99C", primary: "#FF5A36", onPrimary: "#14120F", accent: "#FFD166", line: "#34302A" },
  { name: "Forest and sage", kinds: ["food", "fitness", "booking", "general"], bg: "#F3F5EF", surface: "#FFFFFF", ink: "#17251C", muted: "#56665B", primary: "#2F6B45", onPrimary: "#FFFFFF", accent: "#E9B949", line: "#DDE4D7" },
  { name: "Volt on charcoal", kinds: ["fitness"], bg: "#0F1113", surface: "#1A1D21", ink: "#F2F4F5", muted: "#A2A9B0", primary: "#C8F25A", onPrimary: "#0F1113", accent: "#5AD1F2", line: "#2A2F35" },
  { name: "Coral energy", kinds: ["fitness", "general"], bg: "#FFF7F4", surface: "#FFFFFF", ink: "#251412", muted: "#6F5652", primary: "#D2412F", onPrimary: "#FFFFFF", accent: "#2E9C8F", line: "#F1DFDA" },
  { name: "Ink and signal", kinds: ["bank", "ai", "general"], bg: "#F6F7F9", surface: "#FFFFFF", ink: "#0D1321", muted: "#566074", primary: "#2346D8", onPrimary: "#FFFFFF", accent: "#16B28A", line: "#E2E6EE" },
  { name: "Midnight mint", kinds: ["bank", "ai"], bg: "#0B1220", surface: "#131C2E", ink: "#EAF0FA", muted: "#9AA8BF", primary: "#4FE0B0", onPrimary: "#0B1220", accent: "#8AA8FF", line: "#24304A" },
  { name: "Plum and gold", kinds: ["bank", "shop", "booking"], bg: "#FAF7FB", surface: "#FFFFFF", ink: "#221828", muted: "#655A6D", primary: "#5B2A86", onPrimary: "#FFFFFF", accent: "#D9A441", line: "#E9E1EE" },
  { name: "Ocean and coral", kinds: ["travel", "general"], bg: "#F2F7FA", surface: "#FFFFFF", ink: "#0E2233", muted: "#516676", primary: "#0B6E99", onPrimary: "#FFFFFF", accent: "#FF7A59", line: "#DCE7EE" },
  { name: "Desert dusk", kinds: ["travel", "shop"], bg: "#F7F1EA", surface: "#FFFFFF", ink: "#2B1E1A", muted: "#6C5B53", primary: "#A3482E", onPrimary: "#FFFFFF", accent: "#3D7C8A", line: "#E8DCCF" },
  { name: "Monochrome with lime", kinds: ["shop", "ai", "general"], bg: "#FFFFFF", surface: "#F4F4F2", ink: "#111111", muted: "#5E5E5A", primary: "#111111", onPrimary: "#FFFFFF", accent: "#B6E33A", line: "#E6E6E2" },
  { name: "Lavender night", kinds: ["ai", "booking"], bg: "#12101C", surface: "#1D1A2B", ink: "#F1EEFB", muted: "#ABA4C4", primary: "#A78BFA", onPrimary: "#12101C", accent: "#F9A8D4", line: "#2E2943" },
];

const FONTS: [string, string][] = [
  ["Fraunces", "Inter"], ["Space Grotesk", "Inter"], ["DM Serif Display", "DM Sans"], ["Sora", "Manrope"],
  ["Bricolage Grotesque", "Figtree"], ["Playfair Display", "Source Sans 3"], ["Outfit", "Nunito Sans"], ["Archivo", "Archivo"],
];

const STYLES: Record<Kind, Style[]> = {
  food: ["cards", "editorial"], fitness: ["bento", "cards"], shop: ["editorial", "cards"], bank: ["bento", "cards"],
  travel: ["cards", "editorial"], booking: ["cards", "bento"], ai: ["editorial", "bento"], general: ["cards", "bento", "editorial"],
};

/** A small, stable hash so the same idea and seed give the same look. */
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function lum(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
export function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
}

/** Palettes that pass WCAG AA for body text, muted text and the main button. */
const SAFE = PALETTES.filter((p) => contrast(p.ink, p.bg) >= 4.5 && contrast(p.muted, p.bg) >= 4.5 && contrast(p.muted, p.surface) >= 4.5 && contrast(p.onPrimary, p.primary) >= 4.5);

export function pickLook(kind: Kind, seed: number, wantDark?: boolean): Look {
  let pool = SAFE.filter((p) => p.kinds.includes(kind));
  if (wantDark !== undefined) {
    const byMode = pool.filter((p) => (lum(p.bg) < 0.2) === wantDark);
    if (byMode.length) pool = byMode;
  }
  if (!pool.length) pool = SAFE;
  const p = pool[seed % pool.length]!;
  const [display, text] = FONTS[(seed >>> 3) % FONTS.length]!;
  const styles = STYLES[kind];
  const style = styles[(seed >>> 6) % styles.length]!;
  const radius = [10, 14, 18, 22][(seed >>> 9) % 4]!;
  return {
    tokens: { bg: p.bg, surface: p.surface, ink: p.ink, muted: p.muted, primary: p.primary, onPrimary: p.onPrimary, accent: p.accent, line: p.line, displayFont: display, textFont: text, radius },
    style,
    dark: lum(p.bg) < 0.2,
    palette: p.name,
    fonts: `${display} and ${text}`,
    seed,
  };
}

/** Words in the idea that ask for a dark or light look. */
export function modeFrom(idea: string): boolean | undefined {
  if (/\b(dark|night|noir|sombre|oscuro|black theme)\b/i.test(idea)) return true;
  if (/\b(light|bright|white|clair|blanc|claro)\b/i.test(idea)) return false;
  return undefined;
}

export const PALETTE_COUNT = { all: PALETTES.length, safe: SAFE.length };

/* ---------- v2: palettes by the library's palette moods (lib/library/ai/design.ts MOODS, same order) ---------- */

type MoodPalette = Omit<Palette, "kinds"> & { moods: number[] };

const MOOD_PALETTES: MoodPalette[] = [
  ...PALETTES.map((p) => ({ ...p, moods: ({ "Clay and cream": [0], "Tomato on ink": [2, 8], "Forest and sage": [5], "Volt on charcoal": [8], "Coral energy": [6], "Ink and signal": [1], "Midnight mint": [8, 2], "Plum and gold": [2, 7], "Ocean and coral": [9], "Desert dusk": [0, 7], "Monochrome with lime": [4, 1], "Lavender night": [8, 3] } as Record<string, number[]>)[p.name] ?? [] })),
  { name: "Lilac and peach", moods: [3], bg: "#F7F4FB", surface: "#FFFFFF", ink: "#1E1B2E", muted: "#5F5A73", primary: "#6D4BD8", onPrimary: "#FFFFFF", accent: "#FFB4A2", line: "#E7E2F0" },
  { name: "Butter and ink", moods: [6, 4], bg: "#FFF9E8", surface: "#FFFFFF", ink: "#1C1A14", muted: "#5E5848", primary: "#1C1A14", onPrimary: "#FFE45C", accent: "#FF6B3D", line: "#EFE6C8" },
  { name: "Citrus", moods: [6], bg: "#FFF6EC", surface: "#FFFFFF", ink: "#23160A", muted: "#6A5646", primary: "#C2410C", onPrimary: "#FFFFFF", accent: "#FACC15", line: "#F3E3D1" },
  { name: "Dusty rose", moods: [7, 3], bg: "#F8F2F0", surface: "#FFFFFF", ink: "#2B1D1F", muted: "#6B5A5C", primary: "#9E4A5B", onPrimary: "#FFFFFF", accent: "#7A9E8E", line: "#EBDDD9" },
  { name: "Graphite and orange", moods: [1], bg: "#F4F4F5", surface: "#FFFFFF", ink: "#18181B", muted: "#52525B", primary: "#EA580C", onPrimary: "#18181B", accent: "#0EA5E9", line: "#E4E4E7" },
  { name: "Black tie", moods: [2], bg: "#0E0E10", surface: "#1A1A1E", ink: "#F4F1EA", muted: "#A8A29A", primary: "#D4AF6A", onPrimary: "#0E0E10", accent: "#8FA6C9", line: "#2C2C32" },
  { name: "Emerald night", moods: [2, 8], bg: "#07150F", surface: "#0F2219", ink: "#EAF6EF", muted: "#9CB8A9", primary: "#34D399", onPrimary: "#07150F", accent: "#FBBF24", line: "#1F3A2D" },
  { name: "Sky and coral", moods: [9], bg: "#EEF6FF", surface: "#FFFFFF", ink: "#0B1B2E", muted: "#4E6178", primary: "#1D5FD1", onPrimary: "#FFFFFF", accent: "#FF7F66", line: "#D9E6F5" },
  { name: "Mint fresh", moods: [5], bg: "#F1FAF6", surface: "#FFFFFF", ink: "#0F241C", muted: "#4B6358", primary: "#0F7A55", onPrimary: "#FFFFFF", accent: "#F59E0B", line: "#D6EBE1" },
  { name: "Paper and red", moods: [4], bg: "#FFFFFF", surface: "#F5F5F5", ink: "#0A0A0A", muted: "#525252", primary: "#C8102E", onPrimary: "#FFFFFF", accent: "#0A0A0A", line: "#E5E5E5" },
  { name: "Neon pink", moods: [8], bg: "#0D0B12", surface: "#18151F", ink: "#F5F0FF", muted: "#A79FB8", primary: "#FF4FA3", onPrimary: "#0D0B12", accent: "#5CE1E6", line: "#2A2433" },
  { name: "Olive grove", moods: [0, 5], bg: "#F6F4EC", surface: "#FFFFFF", ink: "#23241A", muted: "#626350", primary: "#5B6B2E", onPrimary: "#FFFFFF", accent: "#D97706", line: "#E4E1D2" },
  { name: "Teal and sand", moods: [9, 0], bg: "#F5F1EA", surface: "#FFFFFF", ink: "#13201F", muted: "#566461", primary: "#0F6E6E", onPrimary: "#FFFFFF", accent: "#E9A23B", line: "#E5DED2" },
  { name: "Cobalt night", moods: [1, 8], bg: "#0A0F1F", surface: "#131A30", ink: "#EEF2FF", muted: "#A3ADC8", primary: "#6E8BFF", onPrimary: "#0A0F1F", accent: "#FFC857", line: "#232C48" },
];

const MOOD_SAFE = MOOD_PALETTES.filter((p) => contrast(p.ink, p.bg) >= 4.5 && contrast(p.muted, p.bg) >= 4.5 && contrast(p.muted, p.surface) >= 4.5 && contrast(p.onPrimary, p.primary) >= 4.5 && contrast(p.ink, p.surface) >= 4.5);

/** A palette for one of the library's moods (index into MOODS), dark or light when the idea asks. */
export function paletteFor(mood: number, seed: number, wantDark?: boolean) {
  let pool = MOOD_SAFE.filter((p) => p.moods.includes(mood));
  if (wantDark !== undefined) {
    const byMode = (pool.length ? pool : MOOD_SAFE).filter((p) => (lum(p.bg) < 0.2) === wantDark);
    if (byMode.length) pool = byMode;
  }
  if (!pool.length) pool = MOOD_SAFE;
  const p = pool[seed % pool.length]!;
  return { palette: p, dark: lum(p.bg) < 0.2 };
}

export const MOOD_PALETTE_COUNT = { all: MOOD_PALETTES.length, safe: MOOD_SAFE.length };
