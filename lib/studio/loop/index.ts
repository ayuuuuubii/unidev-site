/**
 * LOOP engine: uniDev's own app generator for the free generations. It returns the same document as the Claude
 * pipeline ({ plan, screens }), so the board, the prototype, edits and exports work unchanged.
 * - v2 (main): a small open model plans the whole app as blocks (planner.ts) from the idea and LOOP's knowledge of
 *   the apps it names (knowledge.ts); the look comes from the uniDev library's design direction (archetype, fonts,
 *   shape, elevation, density, mood) and its icons; LOOP draws every block (blocks.ts).
 * - v1 (fallback when no model answers): 8 fixed templates with model-written or sample words (screens.ts, text.ts).
 */
import type { Event, Plan } from "../pipeline";
import { SAMPLES, kindOf, nameFrom, type Content } from "./content";
import { hash, modeFrom, pickLook, type Look } from "./design";
import { renderScreens, type ScreenRef } from "./screens";
import { writeText, type TextResult } from "./text";
import { MOODS } from "@/lib/library/ai/design";
import { planDirection } from "@/lib/library/assist";
import { pickUx, uxProfile, type UxProfile, type UxSpec } from "./ux";
import { iconsUsed, renderScreen, type LookV2, type Nav, type ScreenSpec } from "./blocks";
import { htmlPrint, type LoopApp } from "../expo";
import { iconSetFor } from "./icons";
import { makeArt, peepSvg } from "./art";
import { paletteFor } from "./design";
import { planApp, type AppPlan } from "./planner";
import { refById } from "@/components/studio-app/launch";
import type { SiteBrief } from "../site/read";

export const LOOP_MODEL = "loop-2";

const kebab = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "screen";

function refsOf(c: Content): ScreenRef[] {
  const used = new Set<string>();
  return c.screens.map((title, i) => {
    let id = kebab(title);
    if (used.has(id)) id = `${id}-${i + 1}`;
    used.add(id);
    return { id, title };
  });
}

function planOf(c: Content, look: Look, refs: ScreenRef[], idea: string): Plan {
  const tabOf = [null, 0, 1, null, 2, 3] as const;
  const purpose = ["First launch: what the app does and how to start", "The main job of the app at a glance", "Find and filter", "Everything about one item", "Complete the main task", "The customer's account and settings"];
  const content = [
    [c.welcome.title, c.welcome.body],
    [c.home.title, c.home.highlight.label, c.home.section],
    [c.list.search, ...c.list.filters],
    [c.items[0]!.title, c.detail.description],
    c.form.fields.map(([k]) => k),
    c.profile.rows,
  ];
  const actions = [[c.welcome.cta], ["Open an item"], ["Open an item"], [c.detail.cta], [c.form.cta], ["Open a setting"]];
  return {
    appName: c.appName,
    summary: `${c.appName}: ${c.tagline}.`,
    assumptions: [`Made by LOOP from the idea: "${idea.slice(0, 140)}"`],
    direction: { name: `${look.style[0]!.toUpperCase()}${look.style.slice(1)}, ${look.palette.toLowerCase()}`, why: `A ${look.style} layout with ${look.fonts}, chosen by LOOP for this kind of app.` },
    tokens: look.tokens,
    signature: look.style === "bento" ? "The highlight tile on the home screen" : look.style === "editorial" ? "The large lead story with numbered rows" : "The coloured highlight card and the carousel",
    tabs: [...c.tabs],
    screens: refs.map((r, i) => ({ id: r.id, title: r.title, tab: tabOf[i] === null ? "none" : c.tabs[tabOf[i]!]!, purpose: purpose[i]!, content: content[i]!, actions: actions[i]! })),
    platformNotes: "iOS: centred titles, bordered round icon buttons, translucent tab bar. Android: left-aligned titles, borderless 48px icon buttons, pill buttons and a Material navigation bar with a tonal indicator.",
  };
}

export type LoopRun = { plan: Plan; screens: { id: string; title: string; html: string; repairs: number; issues: string[] }[]; model: string; usage: { input: number; output: number }; timing: { textMs: number; buildMs: number; totalMs: number }; text: Pick<TextResult, "source" | "note">; /** v2 only: what code export needs. */ app?: LoopApp };

/** LOOP v1: fixed templates. `sampleOnly` skips the text call (when v2 already used the time). */
async function generateV1(opts: { idea: string; refId?: string | null; seed?: string; emit?: (e: Event) => void; sampleOnly?: boolean }): Promise<LoopRun> {
  const t0 = Date.now();
  const emit = opts.emit ?? (() => {});
  const kind = kindOf(opts.idea, opts.refId);
  const sample: Content = structuredClone(SAMPLES[kind]);
  const name = nameFrom(opts.idea);
  if (name) sample.appName = name.slice(0, 24);
  const look = pickLook(kind, hash(`${opts.idea.toLowerCase().trim()}|${opts.seed ?? ""}`), modeFrom(opts.idea));
  emit({ type: "step", text: `LOOP picked a ${look.style} layout, ${look.palette.toLowerCase()} colours and ${look.fonts}` });

  // The screens are drawn right away with the sample words, so the board fills in at once; the words follow.
  const first = refsOf(sample);
  emit({ type: "plan", plan: planOf(sample, look, first, opts.idea) });
  emit({ type: "step", text: "Writing the words for your app" });
  const text: TextResult = opts.sampleOnly ? { content: sample, source: "sample", ms: 0, usage: { input: 0, output: 0 }, note: "v2 planner failed" } : await writeText(opts.idea, sample);
  const t1 = Date.now();
  const c = text.content;
  if (name) c.appName = name.slice(0, 24);
  const refs = refsOf(c);
  const plan = planOf(c, look, refs, opts.idea);
  const screens = renderScreens(c, kind, look, refs).map((s) => ({ ...s, repairs: 0, issues: [] as string[] }));
  if (c !== sample) emit({ type: "plan", plan });
  for (const s of screens) emit({ type: "screen", screen: s });
  const usage = text.usage;
  emit({ type: "usage", usage });
  const t2 = Date.now();
  return { plan, screens, model: "loop-1", usage, timing: { textMs: t1 - t0, buildMs: t2 - t1, totalMs: t2 - t0 }, text: { source: text.source, note: text.note } };
}

/* ---------- v2 ---------- */

const SUBJECTS: [RegExp, string][] = [
  [/food|restaurant|delivery|burger|pizza|sushi|taco|snack|meal|recipe|grocer|makla/i, "food"], [/coffee|café|cafe|bakery/i, "cup"],
  [/bank|wallet|budget|money|payment|invest|crypto|finance|expense|savings|flous/i, "wallet"], [/fitness|workout|gym|run|yoga|training|sport|pilates/i, "dumbbell"],
  [/flight|travel|trip|airline|voyage|viaje/i, "plane"], [/hotel|stay|airbnb|apartment|rent|property|house/i, "building"], [/car|taxi|ride|driver|rental|parking|tomobil/i, "car"],
  [/shop|store|fashion|clothes|jackets?|coats?|shoes|sell|boutique/i, "bag"], [/barber|salon|beauty|spa|nail|hair/i, "scissors"], [/doctor|clinic|health|medic|pharma/i, "pill"],
  [/\bai\b|assistant|chatbot|gpt|copilot/i, "sparkle"], [/music|podcast|playlist|radio/i, "music"], [/learn|course|lesson|school|study|quiz/i, "school"],
  [/social|community|friends|photo|feed/i, "camera"], [/plant|garden|eco|green/i, "leaf"], [/pet|dog|cat|vet/i, "paw"], [/event|ticket|concert|cinema/i, "ticket"],
];
const subjectOf = (idea: string) => SUBJECTS.find(([re]) => re.test(idea))?.[1] ?? "grid";
const RADIUS = { sharp: 4, soft: 12, round: 20, pill: 22 } as const;

function v2Plan(app: AppPlan, specs: ScreenSpec[], look: LookV2, idea: string, recipe: string[], ux?: { profile: UxProfile; spec: UxSpec }): Plan {
  const words = (sc: ScreenSpec) => sc.blocks.flatMap((b) => Object.values(b).filter((v): v is string => typeof v === "string" && v.length > 1 && v !== b.type)).slice(0, 6);
  return {
    appName: app.appName,
    summary: `${app.appName}${app.tagline ? `: ${app.tagline}` : ""}.`,
    assumptions: [`Made by LOOP from the idea: "${idea.slice(0, 140)}"`, ...(recipe.length ? [`Patterns from ${recipe.join(", ")}`] : []), ...(ux ? [`UX: a ${ux.profile.tone} ${ux.profile.business} app (${ux.profile.from.join("; ")})`, ...ux.spec.why.map((w) => `UX: ${w}`)] : [])],
    direction: { name: `${look.archetype[0]!.toUpperCase()}${look.archetype.slice(1)}, ${look.palette.toLowerCase()}`, why: `${look.shape} corners, ${look.elevation} depth, ${look.density} spacing, ${look.fonts}, icons from ${look.icons.name}, ${look.artName ?? "drawn"} illustrations; chosen from the uniDev library for variety.` },
    tokens: look.tokens,
    signature: `The ${specs.find((s) => s.blocks.some((b) => ["balance", "carousel", "map", "chart", "hero"].includes(b.type)))?.blocks.find((b) => ["balance", "carousel", "map", "chart", "hero"].includes(b.type))?.type ?? "home"} block in the ${look.archetype} style`,
    tabs: app.tabs.map((t) => t.label),
    screens: specs.map((sc) => ({
      id: sc.id,
      title: sc.title,
      tab: sc.tab === null ? "none" : app.tabs[sc.tab]?.label ?? "none",
      purpose: sc.blocks.map((b) => b.type).join(", "),
      content: words(sc),
      actions: sc.blocks.flatMap((b) => (b.type === "cta" ? [b.label] : b.type === "welcome" ? [b.cta] : [])).filter(Boolean),
    })),
    platformNotes: "iOS: centred titles, bordered round icon buttons, translucent tab bar. Android: left-aligned titles, borderless 48px icon buttons, pill buttons and a Material navigation bar with a tonal indicator.",
  };
}

/**
 * Designs an app with LOOP. `seed` adds to the run's randomness (each run is different on purpose), `userId` lets
 * the library steer away from the looks of this customer's recent apps.
 */
export async function generateWithLoop(opts: { idea: string; refId?: string | null; seed?: string; userId?: string | null; site?: SiteBrief | null; emit?: (e: Event) => void; fetcher?: typeof fetch }): Promise<LoopRun> {
  const t0 = Date.now();
  const emit = opts.emit ?? (() => {});
  const ref = refById(opts.refId ?? null);
  const seed = hash(`${opts.idea}|${opts.seed ?? ""}|${Date.now()}|${Math.random()}`) & 0x7fffffff;

  const site = opts.site ?? null;
  // Website -> app: the idea LOOP designs from is the business itself.
  const idea = site ? `A mobile app for ${site.name} (${site.host}). ${site.description} ${opts.idea.replace(/https?:\/\/\S+/g, "").trim()}`.trim() : opts.idea;
  emit({ type: "step", text: site ? `LOOP is reading ${site.host}` : "LOOP is reading your idea" });
  const dir = await planDirection({ idea, userId: opts.userId ?? null, seed }).catch(() => null);
  const archetype = dir?.archetype ?? { id: "card-stack", name: "Card stack", layout: "Stacked rounded cards, horizontal carousels of items, a floating primary action, soft depth." };
  emit({ type: "step", text: `Planning 6 screens in a ${archetype.name.toLowerCase()} layout` });

  const planned = await planApp({ idea, refName: ref?.name ?? null, archetype, site, fetcher: opts.fetcher });
  const app = planned.plan;
  if (!app) {
    const left = 75_000 - (Date.now() - t0);
    const v1 = await generateV1({ idea: opts.idea, refId: opts.refId, seed: opts.seed, emit, sampleOnly: left < 25_000 });
    return { ...v1, usage: { input: v1.usage.input + planned.usage.input, output: v1.usage.output + planned.usage.output }, text: { source: v1.text.source, note: ["v2: " + planned.notes.join("; "), v1.text.note].filter(Boolean).join(" | ") } };
  }
  const t1 = Date.now();
  emit({ type: "step", text: "Drawing the screens with the uniDev library" });

  // Screens and where everything leads in the prototype.
  const used = new Set<string>();
  const tabOf = new Map(app.tabs.map((t, i) => [t.screen, i]));
  const specs: ScreenSpec[] = app.screens.map((s, i) => {
    let id = kebab(s.title);
    if (used.has(id)) id = `${id}-${i + 1}`;
    used.add(id);
    return { id, title: s.title, tab: tabOf.get(i) ?? null, blocks: s.blocks };
  });
  const find = (types: string[], not: string[] = []) => specs.find((sc) => !not.includes(sc.id) && sc.blocks.some((b) => types.includes(b.type)))?.id ?? "";
  const homeId = app.tabs.length ? specs[app.tabs[0]!.screen]!.id : specs[1]?.id ?? specs[0]!.id;
  const detail = find(["hero", "info", "player"]);
  const checkout = find(["summary", "fields", "schedule"], [detail]);
  const done = find(["tracker", "map"], [detail, checkout]);
  // The experience: LOOP's UX library reads the business (planner analysis, website, idea) and picks the patterns.
  const profile = uxProfile(idea, site, app.ux);
  const ux = pickUx(profile, app.tabs.length, seed >>> 7);
  const nav: Nav = { detail: detail || homeId, checkout, done, home: homeId, tabs: app.tabs.map((t) => ({ label: t.label, icon: t.icon, target: specs[t.screen]!.id })),
    spec: ux.nav,
    feel: { splash: ux.splash, skel: ux.skeleton ? "1" : "0", toast: ux.toast, success: ux.success, pull: ux.pullRefresh ? "1" : "0", trans: ux.transition, motion: ux.motion },
    ...(profile.frequent && ux.nav.center ? { action: { label: profile.frequent.label, icon: profile.frequent.icon, target: specs[profile.frequent.screen]!.id } } : {}) };

  // The look: the library's direction, a contrast-checked palette for its mood, its fonts, icons from the library.
  const moodIndex = Math.max(0, dir ? MOODS.indexOf(dir.mood as (typeof MOODS)[number]) : seed % MOODS.length);
  const base = paletteFor(moodIndex, seed >>> 4, site ? site.dark : modeFrom(opts.idea));
  const { palette, dark } = site ? brandPalette(base, site) : base;
  const shape = site?.radius !== undefined ? (site.radius <= 3 ? "sharp" : site.radius <= 10 ? "soft" : site.radius <= 18 ? "round" : "pill") : dir?.shape ?? "round";
  const subject = subjectOf(`${opts.idea} ${ref?.kind ?? ""}`);
  const icons = await iconSetFor(iconsUsed(app.screens, [...app.tabs.map((t) => t.icon), app.ux?.frequent?.icon ?? "plus", subject, "back", "right", "heart", "search", "filter", "send", "check", "play", "music", "grid", "settings"]), seed >>> 2);
  // The library's fonts vary a lot; screen text must stay easy to read, so odd text faces give way to a clear one.
  const READABLE = ["Inter", "DM Sans", "Manrope", "Plus Jakarta Sans", "Figtree", "Outfit", "Work Sans", "Nunito Sans", "IBM Plex Sans", "Rubik", "Karla", "Public Sans", "Albert Sans", "Onest", "Instrument Sans", "Hanken Grotesk"];
  const display = brandFontFor(site) ?? (dir && !/bitcount|peta|zetta|giga|tera|exa|pixel|glitch|3d|outline|shadow|blackletter|stencil|script|hand|brush|prism|cree|tilt|warp|wave|linefont|nabla|honk|glaze|spice|maze|puddles|wet|moonrocks|vinyl|beastly|bubbles|microbe|spray|storm|distressed|dirt|burned|marker|scribble|syllabics|noto|tifinagh|sign/i.test(dir.display.family) ? dir.display.family : "Sora");
  const libText = dir?.text.family ?? "";
  const brandFont = site?.font ? READABLE.find((f) => f.toLowerCase() === site.font!.toLowerCase()) : undefined;
  const text = brandFont ?? (READABLE.includes(libText) ? libText : READABLE[(seed >>> 5) % READABLE.length]!);
  // Illustrations (CC0): Open Doodles scenes in the app's colour, Open Peeps faces for people.
  const ill = makeArt(seed >>> 3, palette.primary, opts.idea);
  const photos = site && site.images.length >= 2 ? photoPicker(site.images) : null;
  const art = { doodle: ill.draw, peep: (n: string) => peepSvg(n), artName: photos ? `${site!.host} photos` : ill.style === "doodles" ? "Open Doodles" : ill.style === "humaaans" ? "Humaaans" : "Open Peeps", ...(photos ? { photo: photos } : {}), ...(site?.logo ? { logo: site.logo, logoTone: site.logoTone } : {}) };
  const look: LookV2 = {
    tokens: { bg: palette.bg, surface: palette.surface, ink: palette.ink, muted: palette.muted, primary: palette.primary, onPrimary: palette.onPrimary, accent: palette.accent, line: palette.line, displayFont: display, textFont: text, radius: RADIUS[shape] },
    archetype: archetype.id, shape, elevation: dir?.elevation ?? "soft", density: dir?.density ?? "regular", dark, palette: palette.name, fonts: `${display} and ${text}`, seed, icons, subject, ...art,
  };

  const ctaTarget = (sc: ScreenSpec) => (sc.id === detail ? checkout || done || homeId : sc.id === checkout ? done || homeId : detail || homeId);
  const screens = specs.map((sc) => ({ id: sc.id, title: sc.title, html: renderScreen(sc, look, nav, ctaTarget(sc)), repairs: 0, issues: [] as string[] }));
  const recipes = RECIPES_USED(opts.idea, ref?.name ?? null);
  const plan = v2Plan(app, specs, look, site ? `${site.url} ${opts.idea}`.trim() : opts.idea, recipes, { profile, spec: ux });
  emit({ type: "plan", plan });
  for (const s of screens) emit({ type: "screen", screen: s });
  emit({ type: "usage", usage: planned.usage });
  // What code export needs (lib/studio/expo): the blocks, the navigation and the look, without the drawing functions.
  const t = look.tokens;
  const loopApp: LoopApp = {
    v: 1, specs, nav, ctas: Object.fromEntries(specs.map((sc) => [sc.id, ctaTarget(sc)])),
    tokens: { bg: t.bg, surface: t.surface, ink: t.ink, muted: t.muted, primary: t.primary, onPrimary: t.onPrimary, accent: t.accent, line: t.line, displayFont: t.displayFont, textFont: t.textFont },
    shape, elevation: look.elevation, density: look.density, dark, seed, subject, icons,
    photos: photos ? site!.images.slice(0, 24) : [], ...(site?.logo ? { logo: site.logo } : {}), html: htmlPrint(screens),
  };
  const t2 = Date.now();
  return { app: loopApp, plan, screens, model: LOOP_MODEL, usage: planned.usage, timing: { textMs: t1 - t0, buildMs: t2 - t1, totalMs: t2 - t0 }, text: { source: planned.source, note: planned.notes.join("; ") || undefined } };
}

import { hintsFor } from "./knowledge";

/* ---------- website -> app ---------- */

const lum = (h: string) => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

/** The library palette, with the customer's brand colours where they keep the text readable. */
function brandPalette(base: ReturnType<typeof paletteFor>, site: SiteBrief): ReturnType<typeof paletteFor> {
  const p = { ...base.palette };
  const { primary, accent, background, text } = site.colors;
  // A near-white or near-black "primary" is usually the page, not the brand: keep the library's colour then.
  if (primary && lum(primary) > 0.03 && lum(primary) < 0.85) {
    p.primary = primary;
    p.onPrimary = contrast(primary, "#FFFFFF") >= 3 ? "#FFFFFF" : "#111111";
  }
  if (accent && accent !== p.primary && lum(accent) > 0.03 && lum(accent) < 0.9) p.accent = accent;
  if (background && contrast(background, p.ink) >= 7) p.bg = background;
  if (text && contrast(text, p.bg) >= 7) p.ink = text;
  p.name = `${site.name} brand`;
  return { palette: p, dark: base.dark };
}

/** The display font: the brand's own when it is a font the screens can load (Google Fonts), else null. */
const GOOGLE_DISPLAY = ["Inter", "DM Sans", "Manrope", "Plus Jakarta Sans", "Figtree", "Outfit", "Work Sans", "Nunito Sans", "IBM Plex Sans", "Rubik", "Karla", "Public Sans", "Albert Sans", "Onest", "Instrument Sans", "Hanken Grotesk", "Sora", "Poppins", "Montserrat", "Lato", "Roboto", "Open Sans", "Raleway", "Playfair Display", "Lora", "Merriweather", "Fraunces", "DM Serif Display", "Cormorant Garamond", "Libre Baskerville", "Space Grotesk", "Syne", "Bricolage Grotesque", "Archivo", "Oswald", "Bebas Neue", "Josefin Sans", "Quicksand", "Nunito", "Mulish", "Barlow", "Urbanist", "Lexend", "Epilogue", "EB Garamond", "Cormorant", "Libre Franklin", "Source Sans 3", "Noto Serif", "Crimson Pro", "Abril Fatface", "Anton", "Unbounded"];
const brandFontFor = (site: SiteBrief | null) => (site?.font ? GOOGLE_DISPLAY.find((f) => f.toLowerCase() === site.font!.toLowerCase()) ?? null : null);

/** Picks one of the customer's photos for a label: the one whose address shares its words, else a steady pick. */
function photoPicker(images: string[]) {
  let next = 0;
  const given = new Map<string, string>();
  return (label: string) => {
    const key = label.toLowerCase().trim();
    if (given.has(key)) return given.get(key)!;
    const words = key.split(/[^a-z0-9]+/).filter((w) => w.length > 3);
    const match = words.length ? images.find((u) => words.some((w) => u.toLowerCase().includes(w))) : undefined;
    const url = match ?? images[next++ % images.length]!;
    given.set(key, url);
    return url;
  };
}
const RECIPES_USED = (idea: string, refName: string | null) => hintsFor(idea, refName).recipes.map((r) => r.name);
