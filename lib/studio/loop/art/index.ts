/**
 * LOOP engine, illustrations (CC0, see LICENSE.md): Open Doodles scenes for welcome screens and banners, recoloured
 * to the app's primary colour, and Open Peeps faces for people (profile, posts, people in lists).
 */
import { createAvatar } from "@dicebear/core";
import * as openPeeps from "@dicebear/open-peeps";
import DOODLES from "./doodles.json";
import HUMAAANS from "./humaaans.json";
import PEEPS from "./peeps.json";

const ALL = DOODLES as Record<string, string>;

/** What each doodle shows, so LOOP picks one that fits the app. */
const TAGS: Record<string, string> = {
  coffee: "food coffee cafe restaurant drink breakfast delivery recipe cook kitchen",
  "ice-cream": "food dessert sweet snack summer delivery restaurant",
  running: "fitness run running sport workout health training",
  sprinting: "fitness run sport speed delivery fast courier race",
  jumping: "fitness sport fun kids game play",
  meditating: "meditation calm sleep mindfulness yoga wellness health mental",
  levitate: "meditation calm wellness dream ai magic",
  float: "calm sleep relax dream travel",
  reading: "learning study books education course school news",
  "sitting-reading": "learning study books education reading library",
  "reading-side": "learning books news notes productivity",
  selfie: "social photo camera friends community share",
  loving: "dating love social friends community",
  unboxing: "shop shopping order delivery package ecommerce marketplace parcel",
  sleek: "fashion style clothes shop beauty salon",
  ballet: "dance fitness class beauty",
  dancing: "music party events dance fun",
  groovy: "music party events fun",
  moshing: "music concert events tickets",
  "dog-jump": "pets dog animals vet walk",
  petting: "pets dog cat animals vet care",
  plant: "plants garden eco green nature home",
  strolling: "travel walk city explore map tourism",
  bikini: "travel beach summer holiday hotel",
  "roller-skating": "fun sport city ride mobility",
  swinging: "kids fun family play",
  chilling: "relax home rent stay hotel",
  laying: "relax home rest sleep",
  sitting: "work productivity finance money bank wallet",
  clumsy: "empty error oops",
  zombieing: "tired empty error",
  rolling: "fun mobility car ride transport",
};

const darker = (hex: string, f = 0.78) => {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const ch = (i: number) => Math.round(parseInt(n.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0");
  return `#${ch(0)}${ch(2)}${ch(4)}`;
};

/** Picks a doodle for this text (app idea, banner title...), different from the ones already used in the app. */
export function pickDoodle(text: string, seed: number, used: Set<string>): string | null {
  const words = text.toLowerCase();
  const scored = Object.entries(TAGS)
    .filter(([name]) => !used.has(name) && !["clumsy", "zombieing"].includes(name))
    .map(([name, tags]) => ({ name, score: tags.split(" ").filter((t) => words.includes(t)).length }))
    .sort((a, b) => b.score - a.score || ((seed + a.name.length) % 7) - ((seed + b.name.length) % 7));
  const best = scored.filter((s) => s.score === scored[0]?.score && s.score > 0);
  const pool = best.length ? best : scored.filter((s) => ["strolling", "selfie", "float", "sitting", "chilling", "reading"].includes(s.name));
  const pick = pool[seed % Math.max(1, pool.length)]?.name ?? null;
  if (pick) used.add(pick);
  return pick;
}

/** The doodle's SVG with its accent colour turned into the app's colour. */
export function doodleSvg(name: string, primary: string): string {
  const svg = ALL[name] ?? "";
  return svg.replace(/#FF5678/gi, primary).replace(/#CF536D/gi, darker(primary)).replace("<svg ", '<svg preserveAspectRatio="xMidYMid meet" aria-hidden="true" ');
}

/** An Open Peeps face for a person's name. */
export function peepSvg(name: string): string {
  return createAvatar(openPeeps, { seed: name || "uniDev" })
    .toString()
    .replace(/<metadata[\s\S]*?<\/metadata>/, "")
    .replace("<svg ", '<svg aria-hidden="true" ');
}


const lighter = (hex: string, f = 0.35) => {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const ch = (i: number) => { const v = parseInt(n.slice(i, i + 2), 16); return Math.round(v + (255 - v) * f).toString(16).padStart(2, "0"); };
  return `#${ch(0)}${ch(2)}${ch(4)}`;
};

export type ArtStyle = "doodles" | "humaaans" | "peeps";

/**
 * One illustration style per app, so all its screens match: Open Doodles scenes (chosen by theme), Humaaans figures
 * or Open Peeps figures (both people standing or sitting), recoloured to the app's primary colour.
 */
export function makeArt(seed: number, primary: string, idea: string) {
  const style: ArtStyle = (["doodles", "humaaans", "peeps"] as const)[seed % 3]!;
  const used = new Set<string>();
  const figures = (set: Record<string, string>) => {
    const keys = Object.keys(set).filter((k) => !used.has(k));
    const sorted = keys.sort((a, b) => ((seed * 31 + a.length * 7 + a.charCodeAt(a.length - 1)) % 97) - ((seed * 31 + b.length * 7 + b.charCodeAt(b.length - 1)) % 97));
    const k = sorted[used.size % Math.max(1, sorted.length)];
    if (!k) return null;
    used.add(k);
    return set[k]!;
  };
  const draw = (text: string): string | null => {
    if (style === "doodles") {
      const n = pickDoodle(`${text} ${idea}`, seed, used);
      return n ? doodleSvg(n, primary) : null;
    }
    const raw = style === "humaaans" ? figures(HUMAAANS as Record<string, string>) : figures(PEEPS as Record<string, string>);
    if (!raw) return null;
    const svg = style === "humaaans"
      ? raw.replace(/#1F28CF/gi, primary).replace(/#2B44FF/gi, lighter(primary, 0.25)).replace(/#2026A2/gi, darker(primary))
      : raw.replace(/#4F66AF/gi, primary);
    return svg.replace("<svg ", '<svg preserveAspectRatio="xMidYMid meet" aria-hidden="true" ');
  };
  return { style, draw };
}
