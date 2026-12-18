/**
 * LOOP engine, UX. The UX pattern library LOOP designs with. Every pattern says when it helps, when it hurts and which
 * apps it suits. `uxProfile` reads the business behind an app (the idea, its website, and the planner's own analysis),
 * `pickUx` turns that profile into this app's experience: navigation, loading, feedback, gestures and transitions, each
 * with the reason it was chosen. Nothing here is a fixed preset: the knobs combine, so two apps rarely feel the same.
 *
 * Sources the rules come from: Apple Human Interface Guidelines (tab bars, loading, sheets, modality), Material 3
 * (navigation bar, FAB, progress), Nielsen Norman Group (skeleton screens, empty states, mobile navigation patterns).
 */
import type { NavSpec } from "./blocks";

export const BUSINESSES = ["shop", "food", "booking", "travel", "finance", "social", "content", "fitness", "health", "education", "mobility", "tool"] as const;
export type Business = (typeof BUSINESSES)[number];
export const TONES = ["luxury", "playful", "serious", "calm", "bold"] as const;
export type Tone = (typeof TONES)[number];

export type UxProfile = {
  business: Business;
  tone: Tone;
  /** The website or brand uses many photos: lists become visual, loading shows image placeholders. */
  imagery: boolean;
  /** The one thing people do again and again (send, scan, post, log, order...), when there is one. */
  frequent?: { label: string; icon: string; screen: number };
  /** Where each part of the profile came from, for the design notes. */
  from: string[];
};

export type UxGroup = "navigation" | "loading" | "feedback" | "gesture" | "transition" | "form" | "content" | "onboarding";
export type UxPattern = { id: string; group: UxGroup; name: string; use: string; avoid: string; fits: readonly Business[] | "all" };

const ALL = "all" as const;
/** The library. Short and factual: the planner reads it, and `pickUx` follows the same rules in code. */
export const UX_PATTERNS: UxPattern[] = [
  // Navigation
  { id: "tab-bar", group: "navigation", name: "Tab bar with labels", use: "3 to 5 top-level places people switch between often; labels make every icon clear", avoid: "actions (a tab is a place, never a button); more than 5 places", fits: ALL },
  { id: "floating-bar", group: "navigation", name: "Floating rounded bar", use: "image-led, lifestyle and brand-first apps; content scrolls under it so photos stay full width", avoid: "dense finance or admin tools where a quiet full-width bar reads as more trustworthy", fits: ["shop", "food", "travel", "booking", "fitness", "social", "content"] },
  { id: "expanding-label", group: "navigation", name: "Icons with the open tab's label", use: "playful, young or sporty brands with 3 or 4 very clear icons; the open tab grows to name itself", avoid: "5 tabs, unusual icons, older or less technical audiences", fits: ["fitness", "social", "food", "content", "education"] },
  { id: "icon-only", group: "navigation", name: "Icon-only bar", use: "visual social and media apps whose icons are universal (home, search, add, profile)", avoid: "any app where an icon could be misread; NN/g: labels raise discoverability", fits: ["social", "content"] },
  { id: "center-action", group: "navigation", name: "Centre action button", use: "one creation or repeat action people do far more than anything else (post, scan, send, log, record)", avoid: "destructive or minor actions; apps without one clear main action (Material: a FAB is for the primary positive action)", fits: ["social", "finance", "fitness", "health", "content", "mobility", "tool"] },
  { id: "top-tabs", group: "navigation", name: "Segmented control or top tabs", use: "switching views of the same content (All / Income / Spending, Upcoming / Past)", avoid: "switching between unrelated places (use the tab bar)", fits: ALL },
  { id: "hub", group: "navigation", name: "Home as a hub of tiles", use: "task apps where people start from a list of services (banking actions, super apps)", avoid: "content apps where the feed should come first", fits: ["finance", "tool", "mobility", "health"] },
  // Loading
  { id: "splash-brand", group: "loading", name: "Brand splash", use: "the app opens: a short moment in the brand colour with the logo; bold and playful brands", avoid: "making people wait: keep it under 1.5 s (HIG: loading should finish before people notice)", fits: ALL },
  { id: "splash-logo", group: "loading", name: "Logo reveal on a calm background", use: "luxury, calm and premium brands: quiet background, the logo fades and settles", avoid: "loud colour floods for premium brands", fits: ALL },
  { id: "skeleton", group: "loading", name: "Skeleton screens", use: "lists, feeds, cards and photos loading in under 10 s: grey shapes of the real layout reduce perceived wait (NN/g)", avoid: "waits over 10 s (use a progress bar) and instant screens (show nothing)", fits: ALL },
  { id: "progress", group: "loading", name: "Progress for processes", use: "payments, uploads, transfers: a button spinner or a bar that tells it is working", avoid: "unknown long waits with no message", fits: ALL },
  // Feedback
  { id: "toast", group: "feedback", name: "Short confirmation toast", use: "small results that need no answer: added, saved, removed, copied", avoid: "errors that need action (show them inline) and anything important to keep", fits: ALL },
  { id: "success-moment", group: "feedback", name: "Success moment", use: "the end of a real task (order placed, booking made, money sent): peak-end rule, people remember endings", avoid: "small actions; making people tap to dismiss", fits: ALL },
  { id: "celebration", group: "feedback", name: "Celebration burst", use: "playful brands and goals reached (streaks, first order, workout done)", avoid: "money and health apps where a calm check is more trustworthy", fits: ["food", "fitness", "education", "social", "shop", "content"] },
  { id: "inline-errors", group: "feedback", name: "Inline field errors", use: "forms: say what is missing next to the field, keep what the person typed", avoid: "error pop-ups that hide the form", fits: ALL },
  { id: "empty-state", group: "feedback", name: "Helpful empty states", use: "an empty basket, inbox or list says why it is empty and offers the next step (NN/g)", avoid: "blank areas that look broken", fits: ALL },
  // Gestures
  { id: "pull-refresh", group: "gesture", name: "Pull to refresh", use: "feeds and lists that change over time (activity, messages, transactions, orders)", avoid: "static screens like settings or a product page", fits: ["social", "content", "finance", "food", "mobility", "health", "fitness"] },
  { id: "swipe-actions", group: "gesture", name: "Swipe a row to act", use: "baskets, inboxes and lists where removing or archiving is common; always with a visible way too", avoid: "the only way to do something (gestures are hidden)", fits: ["shop", "food", "social", "tool", "finance"] },
  { id: "edge-back", group: "gesture", name: "Swipe from the edge to go back", use: "every pushed screen on iOS", avoid: "screens with horizontal drawing or maps at the edge", fits: ALL },
  { id: "sheet-drag", group: "gesture", name: "Bottom sheet that drags to close", use: "filters, options and short tasks tied to the current screen (HIG sheets)", avoid: "long multi-step flows (use full screens)", fits: ALL },
  // Transitions
  { id: "push", group: "transition", name: "Push from the side", use: "going deeper into a hierarchy in task and utility apps: shows where you are", avoid: "switching tabs (tabs never slide)", fits: ALL },
  { id: "fade", group: "transition", name: "Soft cross-fade", use: "premium, calm and editorial brands", avoid: "deep hierarchies where direction helps", fits: ALL },
  { id: "rise", group: "transition", name: "Rise and settle", use: "lively brands: content rises a few pixels and settles with a springy ease", avoid: "serious money and health apps", fits: ALL },
  // Forms, content, onboarding
  { id: "stepper", group: "form", name: "Steppers and choice chips", use: "quantities and small choices: faster than typing, fewer errors", avoid: "free text", fits: ALL },
  { id: "sticky-cta", group: "form", name: "Sticky main button with the total", use: "detail and checkout screens: the price or result is always visible next to the action", avoid: "more than one main button per screen", fits: ALL },
  { id: "carousel", group: "content", name: "Snap carousels", use: "browsing visual items (dishes, stays, classes) without leaving home", avoid: "long lists people must compare (use a list)", fits: ["shop", "food", "travel", "booking", "fitness", "content"] },
  { id: "feed", group: "content", name: "Feed of cards", use: "content and social apps where new things arrive all the time", avoid: "task apps", fits: ["social", "content", "fitness"] },
  { id: "onboarding-short", group: "onboarding", name: "One-screen welcome", use: "a single welcome with one promise and one button; let people in fast", avoid: "long tutorials before people see the app", fits: ALL },
];

/** Words that tell what a business does. First match wins, so the more specific kinds come first. */
const BUSINESS_WORDS: [RegExp, Business][] = [
  [/\b(bank|wallet|pay(ment)?s?|money|fintech|invest|crypto|budget|expense|transfer|loan|insurance|banque|argent|flouss)\b/i, "finance"],
  [/\b(ride|taxi|driver|scooter|car rental|parking|delivery driver|courier|chauffeur|transport)\b/i, "mobility"],
  [/\b(restaurant|food|snack|burger|pizza|tacos?|sushi|cafe|coffee|bakery|kitchen|menu|grocer(y|ies)|meal|cuisine|resto)\b/i, "food"],
  [/\b(hotel|stay|flight|trip|travel|tour|holiday|vacation|airline|voyage|riad)\b/i, "travel"],
  [/\b(book(ing)?|appointment|salon|barber|spa|clinic booking|reservation|rendez-vous|schedule a)\b/i, "booking"],
  [/\b(gym|fitness|workout|yoga|pilates|run(ning)?|training|sport|coach|athlet)\b/i, "fitness"],
  [/\b(health|doctor|clinic|pharmacy|medic|therapy|mental|sleep|meditat|care)\b/i, "health"],
  [/\b(learn|course|school|lesson|class(es)?|tutor|education|academy|quiz|language)\b/i, "education"],
  [/\b(social|community|friends|chat|messag|dating|network|followers|post)\b/i, "social"],
  [/\b(news|magazine|blog|podcast|music|video|stream|recipes?|read(ing)?|articles?|media)\b/i, "content"],
  [/\b(shop|store|boutique|fashion|clothes|wear|shoes|jewel|beauty|cosmetic|furniture|e-?commerce|products?|collection|cart|mode)\b/i, "shop"],
];
const TONE_WORDS: [RegExp, Tone][] = [
  [/\b(luxury|luxe|premium|haute|couture|jewel|bespoke|exclusive|atelier|maison|fine dining|boutique hotel)\b/i, "luxury"],
  [/\b(kids|fun|playful|candy|game|cute|party|colorful|colourful|young|students?)\b/i, "playful"],
  [/\b(calm|mindful|wellness|spa|meditat|sleep|organic|natural|slow)\b/i, "calm"],
  [/\b(bank|insurance|legal|clinic|government|enterprise|b2b|accounting|security|compliance)\b/i, "serious"],
];
const DEFAULT_TONE: Record<Business, Tone> = { shop: "bold", food: "playful", booking: "calm", travel: "calm", finance: "serious", social: "playful", content: "bold", fitness: "bold", health: "calm", education: "playful", mobility: "serious", tool: "serious" };
const SERIF = /serif|garamond|playfair|didot|bodoni|cormorant|lora|merriweather|fraunces|dm serif|libre baskerville|crimson/i;

export type SiteSignals = { description?: string; content?: string; font?: string; radius?: number; dark?: boolean; images?: string[]; personality?: { tone?: string; energy?: string }; buttonRadius?: number };

/** Firecrawl reads a brand's personality ("playful", "minimalist", "modern"... and an energy): LOOP turns it into a tone. */
function toneFromPersonality(site: SiteSignals, business: Business): Tone | undefined {
  const t = site.personality?.tone ?? "", e = site.personality?.energy ?? "";
  if (!t && !e) return undefined;
  const sharp = (site.buttonRadius ?? site.radius ?? 8) <= 4, round = (site.buttonRadius ?? 0) >= 20;
  if (/playful|fun|friendly|whimsical|youthful/.test(t)) return "playful";
  if (/luxur|elegant|sophisticat|premium|refined/.test(t) || (/minimal/.test(t) && (sharp || SERIF.test(site.font ?? "")))) return "luxury";
  if (/calm|serene|warm|soft|gentle/.test(t) || (/minimal/.test(t) && round && e !== "high")) return "calm";
  if (/professional|corporate|trust|serious|technical|authoritative/.test(t)) return "serious";
  if (/bold|energetic|vibrant|dynamic/.test(t) || e === "high") return "bold";
  if (/minimal/.test(t)) return business === "shop" ? "luxury" : "calm";
  return undefined;
}
/** What the planning model concluded about the business (optional, it overrides the guesses when valid). */
export type PlannerUx = { business?: string; tone?: string; frequent?: { label: string; icon: string; screen: number } };

/** Reads the business behind an app: the planner's analysis first, then the website's signals, then the idea's words. */
export function uxProfile(idea: string, site: SiteSignals | null, planner?: PlannerUx | null): UxProfile {
  const from: string[] = [];
  const text = `${idea} ${site?.description ?? ""} ${(site?.content ?? "").slice(0, 3000)}`;
  let business = (BUSINESSES as readonly string[]).includes(planner?.business ?? "") ? (planner!.business as Business) : undefined;
  if (business) from.push("business read by LOOP's planner");
  else {
    business = BUSINESS_WORDS.find(([re]) => re.test(text))?.[1] ?? "tool";
    from.push(site ? "business read from the website's words" : "business read from the idea");
  }
  let tone = (TONES as readonly string[]).includes(planner?.tone ?? "") ? (planner!.tone as Tone) : undefined;
  if (tone) from.push("tone read by LOOP's planner");
  else if (site && (tone = toneFromPersonality(site, business))) from.push(`tone from the website's personality (${[site.personality?.tone, site.personality?.energy && `${site.personality.energy} energy`].filter(Boolean).join(", ")})`);
  else if (site?.font && SERIF.test(site.font) && (site.dark || (site.radius ?? 8) <= 6)) { tone = "luxury"; from.push(`tone from the website's ${site.font} serif and sharp layout`); }
  else {
    const t = TONE_WORDS.find(([re]) => re.test(text))?.[1];
    tone = t ?? (site && (site.radius ?? 0) >= 18 ? "playful" : DEFAULT_TONE[business]);
    from.push(t ? "tone from the brand's words" : site && (site.radius ?? 0) >= 18 ? "tone from the website's round shapes" : `tone usual for ${business} apps`);
  }
  const imagery = (site?.images?.length ?? 0) >= 3 || ["shop", "food", "travel", "booking", "content"].includes(business);
  return { business, tone, imagery, ...(planner?.frequent ? { frequent: planner.frequent } : {}), from };
}

export type UxSpec = {
  nav: NavSpec;
  splash: "brand" | "logo" | "quiet";
  skeleton: boolean;
  toast: "top" | "bottom";
  success: "check" | "burst";
  pullRefresh: boolean;
  transition: "push" | "fade" | "rise";
  motion: "subtle" | "lively";
  /** Pattern ids from the library this app uses. */
  patterns: string[];
  /** One line per choice, for the design notes. */
  why: string[];
};

const pick = <T,>(xs: readonly T[], seed: number) => xs[Math.abs(seed) % xs.length]!;

/** Turns a profile into this app's experience. `tabs` is the number of tabs, `seed` varies between equally good options. */
export function pickUx(p: UxProfile, tabs: number, seed: number): UxSpec {
  const why: string[] = [];
  const patterns = new Set<string>(["tab-bar", "skeleton", "toast", "success-moment", "inline-errors", "empty-state", "edge-back", "sheet-drag", "sticky-cta", "stepper", "onboarding-short", "progress"]);
  const lively = p.tone === "playful" || p.tone === "bold";
  const quietBiz = ["finance", "tool", "health", "mobility"].includes(p.business);

  // Navigation
  const floatOk = !quietBiz && p.tone !== "serious" && (p.imagery || lively);
  const float = floatOk && (p.tone === "luxury" || lively ? true : seed % 3 !== 0);
  const center = !!p.frequent && tabs >= 2 && tabs <= 4 && ["social", "finance", "fitness", "health", "content", "mobility", "tool"].includes(p.business);
  let labels: NavSpec["labels"] = "always";
  if (lively && tabs <= 4 && !center && ["fitness", "social", "food", "content", "education", "shop"].includes(p.business)) labels = pick(["active", "always", "active"] as const, seed >>> 3);
  else if (p.business === "social" && p.imagery && tabs <= 4 && !center && seed % 4 === 0) labels = "none";
  const indicator: NavSpec["indicator"] =
    labels === "active" ? "fill" : p.tone === "serious" ? pick(["none", "line"] as const, seed >>> 2) : p.tone === "luxury" ? pick(["dot", "line"] as const, seed >>> 2) : p.tone === "calm" ? "pill" : pick(["pill", "fill", "dot"] as const, seed >>> 2);
  const nav: NavSpec = { float, labels, indicator, center, blur: !(p.tone === "serious" && seed % 2 === 0) };
  if (float) { patterns.add("floating-bar"); why.push(`Floating navigation: a ${p.tone} ${p.business} brand, so photos and content run full width under the bar.`); }
  else why.push(`Full-width tab bar: ${quietBiz ? `${p.business} apps feel more trustworthy with a quiet, steady bar` : "the clearest choice for this app"}.`);
  if (labels === "active") { patterns.add("expanding-label"); why.push("Only the open tab shows its label and grows: lively, and with few tabs every icon stays clear."); }
  if (labels === "none") { patterns.add("icon-only"); why.push("Icon-only tabs: a visual social app whose icons are universal."); }
  if (center) { patterns.add("center-action"); why.push(`Centre button for "${p.frequent!.label}": the one action people repeat most gets the easiest spot.`); }
  why.push(`Active tab shown with ${indicator === "none" ? "colour only, the quietest marker" : indicator === "line" ? "a thin line, precise and calm" : indicator === "dot" ? (p.tone === "luxury" ? "a small dot, discreet and premium" : "a small dot, light and clean") : indicator === "fill" ? "a solid brand pill, confident" : "a soft tinted pill"}.`);

  // Loading
  const splash: UxSpec["splash"] = p.tone === "luxury" || p.tone === "calm" ? "logo" : p.tone === "serious" ? "quiet" : "brand";
  patterns.add(splash === "brand" ? "splash-brand" : "splash-logo");
  why.push(splash === "brand" ? "Opens on a short splash in the brand colour." : splash === "logo" ? "Opens with the logo settling on a calm background, no colour flood." : "Opens fast on a plain background with the logo: serious apps should not make people wait.");
  const skeleton = true;
  why.push(p.imagery ? "Skeleton placeholders the first time a screen loads, with photo shapes, so the wait feels shorter." : "Skeleton placeholders the first time a screen loads, so the wait feels shorter.");

  // Feedback
  const success: UxSpec["success"] = lively && !quietBiz ? "burst" : "check";
  if (success === "burst") patterns.add("celebration");
  why.push(success === "burst" ? "Finishing a task ends with a small celebration: people remember endings." : "Finishing a task ends on a calm check: reassuring for this kind of app.");
  const toast: UxSpec["toast"] = p.tone === "serious" || p.tone === "luxury" ? "top" : "bottom";

  // Gestures
  const pullRefresh = ["social", "content", "finance", "food", "mobility", "health", "fitness"].includes(p.business);
  if (pullRefresh) { patterns.add("pull-refresh"); why.push("Pull down to refresh lists that change over time."); }
  if (["shop", "food", "social", "tool", "finance"].includes(p.business)) patterns.add("swipe-actions");
  if (p.imagery) patterns.add("carousel");
  if (["social", "content"].includes(p.business)) patterns.add("feed");
  if (["finance", "tool", "mobility", "health"].includes(p.business)) patterns.add("hub");

  // Transitions and motion
  const transition: UxSpec["transition"] = p.tone === "luxury" || p.tone === "calm" ? "fade" : lively ? "rise" : "push";
  patterns.add(transition);
  why.push(transition === "fade" ? "Screens cross-fade softly." : transition === "rise" ? "Screens rise and settle with a springy ease." : "Screens push in from the side, so people know where they are.");

  return { nav, splash, skeleton, toast, success, pullRefresh, transition, motion: lively ? "lively" : "subtle", patterns: [...patterns], why };
}

/** The library as the planner reads it. */
export function uxLibraryPrompt() {
  const byGroup = new Map<UxGroup, UxPattern[]>();
  for (const p of UX_PATTERNS) byGroup.set(p.group, [...(byGroup.get(p.group) ?? []), p]);
  return [...byGroup].map(([g, ps]) => `${g}: ${ps.map((p) => `${p.name} (use: ${p.use}; avoid: ${p.avoid})`).join(" | ")}`).join("\n");
}
