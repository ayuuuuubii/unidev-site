/**
 * Design systems and resource ranking for the AI assistant. Pure module (no server imports), shared by the studio
 * pipeline, the connector and the library retrieval in ../assist.ts.
 *
 * 1. direction(): BEFORE the plan, a seeded design direction (layout archetype, type pairing from the library's
 *    fonts, shape, elevation, density, motion, palette mood), steered away from the customer's recent apps. It goes
 *    into the plan prompt, so two apps for the same idea do not come out alike.
 * 2. designSystem(): AFTER the plan, the full system for the project (colour roles with names, type scale,
 *    spacing scale, radius scale, shadows, interaction styles), built from the plan's tokens and the direction.
 *    Components are then selected against it, and every screen gets it in its prompt.
 * 3. rank(): scores candidate resources for one UI part against the user's intent, the industry, the design
 *    system (dark/light, shape, elevation, density, palette), component quality, framework compatibility,
 *    responsiveness and consistency with the parts already picked, plus seeded jitter for variety.
 */

export type Shape = "sharp" | "soft" | "round" | "pill";
export type Elevation = "flat" | "outlined" | "soft" | "layered" | "hard";
export type Density = "compact" | "regular" | "airy";
export type Motion = "calm" | "snappy" | "springy";
export type Font = { family: string; category: string; weights?: number[]; license?: string };

export type Archetype = { id: string; name: string; layout: string; industries: string[] };
export const ARCHETYPES: Archetype[] = [
  { id: "editorial", name: "Editorial", layout: "Large confident headlines, generous whitespace, content in hairline-separated rows, one strong image per screen, few cards.", industries: ["media", "fashion", "food", "travel", "education"] },
  { id: "card-stack", name: "Card stack", layout: "Stacked rounded cards, horizontal carousels of items, a floating primary action, soft depth.", industries: ["food", "travel", "commerce", "social", "health"] },
  { id: "bento", name: "Bento", layout: "Home built from mixed-size tiles in a tight grid (one hero tile, small stat tiles), consistent gutters.", industries: ["finance", "fitness", "productivity", "health"] },
  { id: "immersive", name: "Immersive media", layout: "Full-bleed visuals with text and controls overlaid, translucent bars, minimal chrome.", industries: ["media", "travel", "fashion", "music"] },
  { id: "utility", name: "Utility lists", layout: "Grouped inset lists, segmented controls, clear section headers, dense but calm, system-like.", industries: ["finance", "productivity", "health", "education"] },
  { id: "dashboard", name: "Dashboard", layout: "Metric tiles, compact charts drawn in CSS, progress rings, a summary header with today's numbers.", industries: ["finance", "fitness", "productivity", "health"] },
  { id: "conversational", name: "Conversational", layout: "Feed or chat-like flow, bubbles and timeline items, an always-visible composer or quick-reply chips.", industries: ["social", "education", "health", "productivity"] },
  { id: "sheet", name: "Map and sheet", layout: "A full-screen canvas (map, photo or pattern) with a draggable bottom sheet holding the content.", industries: ["travel", "food", "commerce", "health"] },
  { id: "magazine", name: "Magazine split", layout: "Asymmetric blocks, numbered sections, oversized numerals and pull quotes, strong typographic rhythm.", industries: ["media", "fashion", "education", "food"] },
  { id: "playful", name: "Playful", layout: "Chunky shapes, sticker-like badges, bold outlines or hard offset shadows, bouncy emphasis.", industries: ["education", "social", "food", "fitness", "music"] },
];

export const MOODS = [
  "warm and earthy (clay, sand, olive)", "cool monochrome with one vivid accent", "dark and luxurious (deep tones, metallic accent)",
  "soft pastels with a deep ink", "high-contrast black and white with a signal colour", "fresh and natural (greens, cream)",
  "sunny and saturated", "muted and sophisticated (dusty tones)", "night mode neon on charcoal", "ocean and sky blues with coral",
];

const INDUSTRY: [string, RegExp][] = [
  ["finance", /bank|wallet|budget|invest|payment|money|crypto|finance|épargne|banque|dinero|geld|finanz/i],
  ["fitness", /workout|fitness|gym|run|training|yoga|steps|sport|entraîn|entren|treino/i],
  ["health", /health|doctor|clinic|medic|therapy|sleep|meditat|santé|salud|saúde|gesundheit|wellness/i],
  ["food", /food|restaurant|recipe|meal|coffee|café|delivery|bakery|cuisine|recette|comida|essen|snack/i],
  ["travel", /travel|flight|hotel|trip|booking|tour|voyage|viaje|reise|airline/i],
  ["commerce", /shop|store|cart|product|market|boutique|tienda|loja|e-?commerce|retail/i],
  ["fashion", /fashion|clothing|apparel|style|wardrobe|mode|moda|outfit/i],
  ["education", /learn|course|school|lesson|study|quiz|language|cours|curso|lernen/i],
  ["social", /social|friends|community|chat|dating|network|share|communauté/i],
  ["media", /news|magazine|podcast|video|stream|read|article|blog|médias/i],
  ["music", /music|playlist|song|artist|concert|musique|música/i],
  ["productivity", /task|todo|note|calendar|project|team|work|crm|productiv|tâche/i],
];

export function industryOf(text: string) {
  let best = "general", n = 0;
  for (const [id, re] of INDUSTRY) {
    const c = (text.match(new RegExp(re.source, "gi")) ?? []).length;
    if (c > n) { best = id; n = c; }
  }
  return best;
}

export type Direction = {
  seed: number;
  industry: string;
  archetype: Archetype;
  display: Font;
  text: Font;
  shape: Shape;
  elevation: Elevation;
  density: Density;
  motion: Motion;
  mood: string;
};

export type Recent = { archetypes: string[]; fonts: string[]; moods: string[] };

function weighted<T>(items: T[], weight: (t: T) => number, rand: () => number) {
  const w = items.map((t) => Math.max(0.0001, weight(t)));
  let r = rand() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) { r -= w[i]!; if (r <= 0) return items[i]!; }
  return items[items.length - 1]!;
}

/** The seeded direction for one run. `fonts` are library candidates per category (display, serif, sans). */
export function direction(opts: { seed: number; text: string; rand: () => number; fonts: { display: Font[]; serif: Font[]; sans: Font[] }; recent?: Recent }): Direction {
  const { rand } = opts;
  const recent = opts.recent ?? { archetypes: [], fonts: [], moods: [] };
  const industry = industryOf(opts.text);
  const archetype = weighted(ARCHETYPES, (a) => (a.industries.includes(industry) ? 3 : 1) * (recent.archetypes.includes(a.id) ? 0.15 : 1), rand);
  const fresh = (list: Font[]) => list.filter((f) => !recent.fonts.includes(f.family));
  const pick = (list: Font[]) => (fresh(list).length ? fresh(list) : list)[Math.floor(rand() * Math.max(1, (fresh(list).length || list.length)))];
  // Display face: serif for editorial/magazine moods more often, a display face for playful, else sans or serif.
  const displayPool = archetype.id === "playful" ? opts.fonts.display : ["editorial", "magazine"].includes(archetype.id) ? (rand() < 0.7 ? opts.fonts.serif : opts.fonts.display) : rand() < 0.45 ? opts.fonts.serif : rand() < 0.5 ? opts.fonts.display : opts.fonts.sans;
  const display = pick(displayPool.length ? displayPool : opts.fonts.sans) ?? { family: "Inter", category: "sans-serif" };
  const text = pick(opts.fonts.sans.filter((f) => f.family !== display.family)) ?? { family: "Inter", category: "sans-serif" };
  const shape = weighted<Shape>(["sharp", "soft", "round", "pill"], (s) => (archetype.id === "playful" && s === "round" ? 3 : archetype.id === "utility" && s === "soft" ? 3 : archetype.id === "editorial" && s === "sharp" ? 2.5 : 1), rand);
  const elevation = weighted<Elevation>(["flat", "outlined", "soft", "layered", "hard"], (e) => (archetype.id === "playful" && e === "hard" ? 3 : archetype.id === "card-stack" && e === "soft" ? 2.5 : ["editorial", "magazine"].includes(archetype.id) && (e === "flat" || e === "outlined") ? 2.5 : e === "hard" ? 0.4 : 1), rand);
  const density = weighted<Density>(["compact", "regular", "airy"], (d) => (archetype.id === "dashboard" && d === "compact" ? 3 : archetype.id === "editorial" && d === "airy" ? 3 : d === "regular" ? 1.5 : 1), rand);
  const motion = weighted<Motion>(["calm", "snappy", "springy"], (m) => (archetype.id === "playful" && m === "springy" ? 3 : industry === "finance" && m === "calm" ? 2 : 1), rand);
  const mood = weighted(MOODS, (m) => (recent.moods.includes(m) ? 0.1 : 1), rand);
  return { seed: opts.seed, industry, archetype, display, text, shape, elevation, density, motion, mood };
}

/** The direction as instructions for the plan step. */
export function directionPrompt(d: Direction) {
  return [
    "## Design direction for this app (chosen for variety; follow it unless it clearly clashes with the idea, then say so in the direction's why)",
    `- Layout archetype: ${d.archetype.name}. ${d.archetype.layout}`,
    `- Typography: display font "${d.display.family}" (${d.display.category}), text font "${d.text.family}". Use exactly these two Google Fonts families as displayFont and textFont.`,
    `- Shape: ${d.shape} corners (radius token ${RADIUS[d.shape][1]}px). Elevation: ${d.elevation}. Density: ${d.density}. Motion: ${d.motion}.`,
    `- Palette mood: ${d.mood}. Derive all eight colour tokens from this mood with WCAG AA contrast for text.`,
  ].join("\n");
}

const RADIUS: Record<Shape, [number, number, number]> = { sharp: [2, 4, 8], soft: [6, 10, 16], round: [12, 18, 28], pill: [10, 20, 999] };
const SPACING: Record<Density, number[]> = { compact: [2, 4, 8, 12, 16, 20, 24, 32], regular: [4, 8, 12, 16, 24, 32, 40, 56], airy: [4, 8, 16, 24, 32, 48, 64, 80] };
const SHADOWS: Record<Elevation, [string, string, string]> = {
  flat: ["none", "none", "0 1px 0 var(--line)"],
  outlined: ["0 0 0 1px var(--line)", "0 0 0 1px var(--line)", "0 0 0 1.5px var(--ink)"],
  soft: ["0 1px 2px rgb(0 0 0 / .06)", "0 4px 14px rgb(0 0 0 / .08)", "0 12px 32px rgb(0 0 0 / .12)"],
  layered: ["0 1px 1px rgb(0 0 0 / .05), 0 2px 4px rgb(0 0 0 / .05)", "0 2px 4px rgb(0 0 0 / .05), 0 8px 16px rgb(0 0 0 / .07)", "0 4px 8px rgb(0 0 0 / .06), 0 16px 40px rgb(0 0 0 / .12)"],
  hard: ["2px 2px 0 var(--ink)", "4px 4px 0 var(--ink)", "6px 6px 0 var(--ink)"],
};
const MOTION: Record<Motion, { duration: string; easing: string; press: string }> = {
  calm: { duration: "220ms", easing: "cubic-bezier(.2,.7,.2,1)", press: "opacity .85" },
  snappy: { duration: "140ms", easing: "cubic-bezier(.3,0,.2,1)", press: "scale(.97)" },
  springy: { duration: "320ms", easing: "cubic-bezier(.34,1.56,.64,1)", press: "scale(.94) then spring back" },
};

export type Tokens = { bg: string; surface: string; ink: string; muted: string; primary: string; onPrimary: string; accent: string; line: string; displayFont: string; textFont: string; radius: number };

export type DesignSystem = {
  seed: number;
  industry: string;
  archetype: { id: string; name: string; layout: string };
  dark: boolean;
  colors: { role: string; hex: string; name?: string }[];
  typography: { display: string; text: string; scale: number[]; weights: { display: number; text: number; strong: number } };
  spacing: number[];
  radius: { sm: number; md: number; lg: number };
  shadows: { sm: string; md: string; lg: string };
  interaction: { duration: string; easing: string; press: string; focus: string; touch: number };
  shape: Shape; elevation: Elevation; density: Density; motion: Motion; mood: string;
};

export function luminance(hex: string) {
  const h = hex.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** The project's design system: plan tokens + direction, before any component is selected. */
export function designSystem(tokens: Tokens, d: Direction, names: Record<string, string> = {}): DesignSystem {
  const roles: [string, string][] = [["background", tokens.bg], ["surface", tokens.surface], ["ink", tokens.ink], ["muted", tokens.muted], ["primary", tokens.primary], ["on-primary", tokens.onPrimary], ["accent", tokens.accent], ["line", tokens.line]];
  const shape = d.shape;
  const r = RADIUS[shape];
  // The plan's radius wins for the middle step; the scale keeps its proportions around it.
  const md = Number.isFinite(tokens.radius) ? tokens.radius : r[1];
  const base = d.density === "compact" ? 15 : d.density === "airy" ? 17 : 16;
  const ratio = ["editorial", "magazine"].includes(d.archetype.id) ? 1.333 : d.archetype.id === "utility" || d.archetype.id === "dashboard" ? 1.2 : 1.25;
  const scale = [-2, -1, 0, 1, 2, 3, 4].map((i) => Math.round(base * ratio ** i));
  return {
    seed: d.seed, industry: d.industry, archetype: { id: d.archetype.id, name: d.archetype.name, layout: d.archetype.layout },
    dark: luminance(tokens.bg) < 0.35,
    colors: roles.map(([role, hex]) => ({ role, hex, name: names[hex.toLowerCase()] })),
    typography: { display: tokens.displayFont, text: tokens.textFont, scale, weights: { display: d.archetype.id === "playful" ? 800 : d.archetype.id === "editorial" ? 500 : 700, text: 400, strong: 600 } },
    spacing: SPACING[d.density],
    radius: { sm: Math.max(0, Math.round(md * (r[0] / r[1]))), md, lg: shape === "pill" ? 999 : Math.round(md * (r[2] / r[1])) },
    shadows: { sm: SHADOWS[d.elevation][0], md: SHADOWS[d.elevation][1], lg: SHADOWS[d.elevation][2] },
    interaction: { ...MOTION[d.motion], focus: "2px solid var(--primary) with 2px offset (visible on keyboard focus)", touch: 44 },
    shape, elevation: d.elevation, density: d.density, motion: d.motion, mood: d.mood,
  };
}

/** The design system as instructions every screen follows (same values on every screen = one coherent app). */
export function designPrompt(ds: DesignSystem) {
  const c = ds.colors.map((x) => `${x.role} ${x.hex}${x.name ? ` "${x.name}"` : ""}`).join(", ");
  return [
    `## Design system (${ds.archetype.name}, ${ds.mood}) - use these values on every screen`,
    `- Layout: ${ds.archetype.layout}`,
    `- Colours (already the plan tokens): ${c}.`,
    `- Type: ${ds.typography.display} for headings (weight ${ds.typography.weights.display}), ${ds.typography.text} for text (${ds.typography.weights.text}, strong ${ds.typography.weights.strong}). Scale in px: ${ds.typography.scale.join(", ")}.`,
    `- Spacing scale in px: ${ds.spacing.join(", ")} (only these values for padding, gaps and margins).`,
    `- Radius: small ${ds.radius.sm}px, medium ${ds.radius.md}px (= --radius), large ${ds.radius.lg}px. Shape language: ${ds.shape}.`,
    `- Elevation (${ds.elevation}): small "${ds.shadows.sm}", medium "${ds.shadows.md}", large "${ds.shadows.lg}".`,
    `- Interaction: transitions ${ds.interaction.duration} ${ds.interaction.easing}; pressed state ${ds.interaction.press}; focus ${ds.interaction.focus}; touch targets at least ${ds.interaction.touch}px.`,
    "- Restyle every library component with these values (its radius, shadow, spacing and type), so all parts read as one family.",
  ].join("\n");
}

// --- Ranking -----------------------------------------------------------------------------------------------------

export type Candidate = {
  slug: string; title: string; author: string | null; license: string | null; source_id: string; framework: string | null;
  subcategory: string | null; tags: string[] | null; description: string | null; attribution: string | null;
  quality: number; dims: Partial<Record<"responsive" | "accessibility" | "code" | "adaptability" | "consistency", number>>;
  flags: string[]; style: { dark?: boolean; radius?: Shape; shadow?: string; density?: Density; effects?: string[]; colors?: number };
  html: string | null; css: string | null; code: string | null;
};

const SHAPES: Shape[] = ["sharp", "soft", "round", "pill"];
const SHADOW_FOR: Record<Elevation, string[]> = { flat: ["none"], outlined: ["none", "soft"], soft: ["soft"], layered: ["soft", "glow"], hard: ["hard"] };
const CALM = /monochrome|sophisticated|earthy|natural|pastel|luxurious|black and white/;

export const words = (s: string) => new Set((s.toLowerCase().match(/\p{L}{3,}/gu) ?? []).filter((w) => !STOP.has(w)));
const STOP = new Set(["the", "and", "for", "with", "your", "you", "that", "this", "from", "app", "screen", "les", "des", "une", "pour", "avec", "dans", "por", "con", "para", "und", "der", "die", "das"]);

export type RankContext = { ds: DesignSystem | null; intent: Set<string>; industry: string; picked: Candidate[]; rand: () => number };

/** One candidate's score (0..~1.1) and why, for the selection and for reports. */
export function score(c: Candidate, ctx: RankContext) {
  const parts: Record<string, number> = {};
  parts.quality = 0.34 * (c.quality / 100);
  const text = words(`${c.title} ${(c.tags ?? []).join(" ")} ${c.description ?? ""} ${c.subcategory ?? ""}`);
  let hits = 0;
  for (const w of text) if (ctx.intent.has(w)) hits++;
  parts.intent = 0.14 * Math.min(1, hits / 3);
  parts.industry = text.has(ctx.industry) || (c.tags ?? []).some((t) => t.toLowerCase().includes(ctx.industry)) ? 0.04 : 0;
  if (ctx.ds) {
    const st = c.style ?? {};
    parts.theme = st.dark === undefined ? 0.04 : st.dark === ctx.ds.dark ? 0.08 : 0;
    const a = SHAPES.indexOf(st.radius ?? "soft"), b = SHAPES.indexOf(ctx.ds.shape);
    parts.shape = 0.1 * (a === b ? 1 : Math.abs(a - b) === 1 ? 0.5 : 0);
    parts.elevation = SHADOW_FOR[ctx.ds.elevation].includes(st.shadow ?? "none") ? 0.07 : st.shadow === "neu" ? 0 : 0.02;
    parts.density = st.density === ctx.ds.density ? 0.04 : 0.015;
    parts.palette = CALM.test(ctx.ds.mood) && (c.flags.includes("rainbow") || c.flags.includes("neon") || (st.effects ?? []).includes("glow-text")) ? -0.06 : 0;
  }
  if (ctx.picked.length) {
    const same = ctx.picked.filter((p) => p.style?.radius === c.style?.radius && (p.style?.shadow ?? "none") === (c.style?.shadow ?? "none")).length;
    parts.consistency = 0.08 * (same / ctx.picked.length);
  }
  parts.framework = c.framework === "html-css" ? 0.05 : c.framework === "tailwind" || ["hyperui", "flowbite"].includes(c.source_id) ? 0.045 : 0.02;
  parts.adaptable = 0.05 * ((c.dims.adaptability ?? 60) / 100);
  parts.responsive = 0.04 * ((c.dims.responsive ?? 60) / 100);
  const bad = ["lorem-ipsum", "placeholder-text", "needs-script", "hover-only-content", "hardcoded-font", "outline-removed"];
  parts.penalties = -0.03 * c.flags.filter((f) => bad.includes(f)).length;
  // Lighter code adapts better and leaves room in the screen prompt.
  const size = (c.html?.length ?? 0) + (c.css?.length ?? 0) || (c.code?.length ?? 0);
  parts.size = -0.06 * Math.min(1, Math.max(0, size - 3500) / 9000);
  parts.variety = 0.12 * ctx.rand();
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  return { total, parts };
}

/** Ranks candidates; keeps at most one per author so a need never shows three pieces by the same person. */
export function rank(cands: Candidate[], ctx: RankContext, max: number) {
  const scored = cands.map((c) => ({ c, s: score(c, ctx) })).sort((a, b) => b.s.total - a.s.total);
  const authors = new Set<string>();
  const out: { c: Candidate; s: ReturnType<typeof score> }[] = [];
  for (const x of scored) {
    const a = x.c.author ?? x.c.slug;
    if (authors.has(a)) continue;
    authors.add(a);
    out.push(x);
    if (out.length >= max) break;
  }
  return out;
}
