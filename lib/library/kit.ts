import { designPrompt, type DesignSystem } from "./ai/design";

/**
 * The library kit: real open-source components and icons picked for one app, shared by every screen so the app stays
 * coherent. Pure module (no server imports): the studio pipeline and the connector both format and check kits here.
 * The retrieval itself lives in ./assist.ts (server only).
 */

export type KitComponent = {
  need: string; // what it is for, e.g. "Primary action button"
  sub: string; // library subcategory
  slug: string;
  title: string;
  author: string | null;
  license: string;
  attribution: string;
  url: string; // its library page
  html: string;
  css: string;
  screens: string[]; // plan screen ids where it fits ("*" = anywhere)
};

export type KitIcon = { concept: string; name: string; svg: string };

/** A library resource used as a reference only (React, Vue, React Native, big Tailwind sections): its structure is
 * rebuilt in HTML/CSS for the screen, its code never runs. Credited like a component when a screen is based on it. */
export type KitReference = {
  purpose: string; slug: string; title: string; author: string | null; license: string; attribution: string; url: string;
  source: string; framework: string; excerpt: string;
};

export type KitFont = { family: string; license: string; url: string };

export type Kit = {
  seed: number;
  components: KitComponent[];
  /** Other candidates per need, for the selection step (the pipeline's chooser, or the customer's own Claude). */
  alternatives: Record<string, KitComponent[]>;
  iconSet: { prefix: string; name: string; license: string; url: string } | null;
  icons: KitIcon[];
  /** How to adapt the picks so they read as one family (written by the selection step). */
  notes?: string;
  /** The project's design system, made before the components were selected (see ./ai/design.ts). */
  design?: DesignSystem;
  references?: KitReference[];
  fonts?: KitFont[];
};

export type Credit = { slug: string; title: string; author: string | null; license: string; attribution: string; url: string };
export type LibraryInfo = {
  seed: number; credits: Credit[]; icons: { set: string; license: string; url: string } | null;
  fonts?: KitFont[];
  design?: { archetype: string; mood: string; shape: string; elevation: string; density: string; motion: string };
};

/** The comment a screen keeps where it uses a library component (also the MIT notice for that piece). */
export const marker = (c: Pick<KitComponent, "slug" | "title" | "author" | "license">) =>
  `<!-- uniDev library: ${c.slug} | ${c.title}${c.author ? ` by ${c.author}` : ""} | ${c.license} -->`;

export const iconMarker = (s: { name: string; license: string }) => `<!-- uniDev library icons: ${s.name} | ${s.license} -->`;

export const markersIn = (html: string) => [...html.matchAll(/<!--\s*uniDev library:\s*([a-z0-9-]+)\s*\|/g)].map((m) => m[1]!);

export const KIT_RULES = `## Library components (real open-source code, keep the credits)
Below are components picked for this app from the uniDev library. Use them as the starting point for the matching parts of the screen instead of inventing those parts from scratch:
- Adapt, don't paste: keep the component's structure and its signature effect, but restyle it with the plan tokens (every colour becomes a CSS variable from :root, radius from --radius, fonts from the plan), resize it for a 390px phone and 44px touch targets, and put the app's real content in it.
- Rename every class of a component with a short prefix (for example .k-btn-...) so components never clash with each other or with the screen's own CSS. Remove hover-only effects that hide content on touch screens.
- Coherence: use the same component for the same job on every screen (one primary button style, one card style, one input style). Never mix two button styles for the same role.
- Credits: wherever you use one, put its comment line exactly as given (it starts with "<!-- uniDev library:") right before the element. Do not invent credit comments for components that are not listed.
- Icons: use the listed SVG icons inline (same icon set across the whole app), coloured with currentColor and sized 20 to 24px. Draw other images with CSS.`;

/** The kit as prompt text for one screen: full code for the components this screen needs, names for the rest. */
export function kitPrompt(kit: Kit, screenId?: string) {
  if (!kit.components.length && !kit.icons.length) return "";
  const here = (c: KitComponent) => !screenId || c.screens.includes("*") || c.screens.includes(screenId);
  const full = kit.components.filter(here);
  const other = kit.components.filter((c) => !here(c));
  const parts = [KIT_RULES];
  if (kit.design) parts.unshift(designPrompt(kit.design));
  if (kit.notes) parts.push(`Kit notes for this app: ${kit.notes}`);
  for (const c of full) {
    parts.push(`### ${c.need}: ${c.title}${c.author ? ` by ${c.author}` : ""} (${c.license})\nCredit comment: ${marker(c)}\nHTML:\n${c.html}\nCSS:\n${c.css}`);
  }
  if (kit.references?.length) parts.push(referencesPrompt(kit.references));
  if (other.length) parts.push(`Also in this app's kit (used on other screens; reuse the same look if this screen needs that part): ${other.map((c) => `${c.need} = ${c.title}`).join("; ")}.`);
  if (kit.icons.length && kit.iconSet) {
    parts.push(`### Icons: ${kit.iconSet.name} (${kit.iconSet.license})\nWhen the screen uses these icons, keep this comment once in <head>: ${iconMarker(kit.iconSet)}\n${kit.icons.map((i) => `${i.concept} (${i.name}): ${i.svg}`).join("\n")}`);
  }
  return parts.join("\n\n");
}

/** References: structure to rebuild in HTML/CSS (never React or Vue code in the screen). */
export function referencesPrompt(refs: KitReference[]) {
  return [
    "## References from the library (study, then rebuild in plain HTML/CSS)",
    "These are open-source React, Vue or large Tailwind pieces. Do not copy their framework code, imports or classes: take the layout idea, hierarchy or effect and rebuild it with the design system above, with no script. If a part of the screen is clearly based on one, put its credit comment right before that part.",
    ...refs.map((r) => `### ${r.purpose}: ${r.title}${r.author ? ` by ${r.author}` : ""} (${r.source}, ${r.framework}, ${r.license})\nCredit comment: ${marker(r)}\n${r.excerpt}`),
  ].join("\n\n");
}

/** Credits for the components a document really uses (found by their comment), plus the icon set if icons are inline. */
export function creditsFor(kit: Kit | null, screensHtml: string[], known: Credit[] = []): LibraryInfo | null {
  if (!kit) return known.length ? { seed: 0, credits: known, icons: null } : null;
  const used = new Set(screensHtml.flatMap(markersIn));
  const pool: Pick<KitComponent, "slug" | "title" | "author" | "license" | "attribution" | "url">[] = [...kit.components, ...Object.values(kit.alternatives).flat(), ...(kit.references ?? [])];
  const credits = new Map<string, Credit>(known.map((c) => [c.slug, c]));
  for (const c of pool) {
    if (used.has(c.slug) && !credits.has(c.slug)) credits.set(c.slug, { slug: c.slug, title: c.title, author: c.author, license: c.license, attribution: c.attribution, url: c.url });
  }
  const iconUsed = kit.iconSet && (screensHtml.some((h) => h.includes(iconMarker(kit.iconSet!))) || kit.icons.some((i) => {
    const d = i.svg.match(/\sd="([^"]{12,40})/)?.[1];
    return d ? screensHtml.some((h) => h.includes(d)) : false;
  }));
  const fonts = (kit.fonts ?? []).filter((f) => screensHtml.some((h) => h.includes(f.family) || h.includes(f.family.replace(/ /g, "+"))));
  const d = kit.design;
  return {
    seed: kit.seed,
    credits: [...credits.values()],
    icons: iconUsed && kit.iconSet ? { set: kit.iconSet.name, license: kit.iconSet.license, url: kit.iconSet.url } : null,
    fonts,
    design: d ? { archetype: d.archetype.name, mood: d.mood, shape: d.shape, elevation: d.elevation, density: d.density, motion: d.motion } : undefined,
  };
}

/** Small seeded random generator, so a run's picks can be reproduced from its seed. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The kit for an assistant that picks for itself: every candidate per need, with its code and credit comment. */
export function kitForAssistant(kit: Kit) {
  const parts = [...(kit.design ? [designPrompt(kit.design)] : []), KIT_RULES, "Pick ONE candidate per need (the one that best fits the plan's direction), then use it on every screen that needs that part."];
  for (const c of kit.components) {
    const list = [c, ...(kit.alternatives[c.need] ?? [])];
    parts.push(`## Need: ${c.need} (screens: ${c.screens.join(", ")})\n${list.map((x, i) => `### Candidate ${i + 1}: ${x.title}${x.author ? ` by ${x.author}` : ""} (${x.license}) [${x.slug}]\nCredit comment: ${marker(x)}\nHTML:\n${x.html}\nCSS:\n${x.css}`).join("\n\n")}`);
  }
  if (kit.references?.length) parts.push(referencesPrompt(kit.references));
  if (kit.icons.length && kit.iconSet) parts.push(`## Icons: ${kit.iconSet.name} (${kit.iconSet.license})\nKeep this comment once in <head> of screens that use them: ${iconMarker(kit.iconSet)}\n${kit.icons.map((i) => `${i.concept} (${i.name}): ${i.svg}`).join("\n")}`);
  return parts.join("\n\n");
}
