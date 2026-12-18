/**
 * LOOP engine v2, planner. One call to the text model turns the customer's idea into the whole app: its name, the
 * tab bar and six screens made of blocks from the catalogue (blocks.ts), following what the customer asked for and
 * what LOOP knows about the apps they named (knowledge.ts). Every block is checked before it is drawn.
 */
import { BLOCK_TYPES, CATALOGUE, cleanBlock, type Block } from "./blocks";
import { BUSINESSES, TONES, uxLibraryPrompt, type PlannerUx } from "./ux";
import { ICON_CONCEPTS } from "./icons";
import { hintsFor, hintsPrompt } from "./knowledge";
import { askModels, languageOf } from "./text";

/** Common Darija words (Latin letters), so the model reads a Moroccan idea right. */
const DARIJA: [RegExp, string][] = [
  [/\bkra\b|\bkri\b|nkri|tkri/i, "kra / kri = to rent, rental"], [/tomobil|tonobil|tomobilat/i, "tomobil = car"], [/makla|ma9la|mak?la/i, "makla = food"],
  [/\bdar\b|\bdyour\b/i, "dar = house"], [/hanout|7anout/i, "hanout = small shop"], [/\bbghit\b|\bbgha\b/i, "bghit = I want"], [/\bdyal\b|\bdial\b/i, "dyal = of / for"],
  [/flous|floos/i, "flous = money"], [/\bkhdma\b|\bkhedma\b/i, "khdma = work, job"], [/tbib|sbitar/i, "tbib = doctor, sbitar = hospital"], [/l?7wayj|hwayj/i, "7wayj = clothes"],
  [/\bsafar\b|\bsfr\b/i, "safar = travel"], [/9raya|qraya|\bmadrasa\b/i, "9raya = studies, madrasa = school"], [/\btaxi\b|tobis|tram/i, "tobis = bus"], [/\bhjz\b|7jz|reserv/i, "7jz = to book"],
];

export type AppPlan = { appName: string; tagline: string; tabs: { label: string; icon: string; screen: number }[]; ux?: PlannerUx; screens: { title: string; blocks: Block[] }[] };

const SYSTEM = `You are LOOP, uniDev's mobile app designer. From a customer's idea you plan a complete, realistic mobile app of exactly 6 screens and describe every screen as blocks from a fixed catalogue. Reply with one JSON object only:
{"appName": str, "tagline": str, "tabs": [{"label": str, "icon": icon, "screen": 0-5}] (3-5 tabs), "ux": {"business": ${BUSINESSES.map((b) => `"${b}"`).join("|")}, "tone": ${TONES.map((t) => `"${t}"`).join("|")}, "frequent": {"label": str, "icon": icon, "screen": 0-5} or null}, "screens": [{"title": str, "blocks": [block, ...]}] (exactly 6)}

${CATALOGUE}

Icons (use only these names): ${ICON_CONCEPTS.join(", ")}.

Rules:
- Follow the customer's request closely: the screens they mention, the apps they name as references, their audience, city and currency.
- The 6 screens form one real flow for the main job of the app (for example browse, pick, detail, basket, pay, track). Every screen is different.
- Screen 1 is a "welcome" block alone, unless the idea asks for something else first.
- 3 to 6 blocks per screen, top to bottom as they appear. Start most screens with "appbar" or "greeting". A detail screen starts with "hero". Use "cta" for the main action of a screen that has one (add to basket, pay, book, send).
- Mix the blocks: use a wide variety across the app (carousel, grid, list, categories, stats, chart, map, tracker, schedule, chat, options, summary...), whatever fits this app best.
- "ux" is your UX analysis of this business. "business": what it mainly is. "tone": how the brand feels (luxury, playful, serious, calm or bold), from its words, website, audience and references. "frequent": the ONE action people repeat far more than anything else (send money, scan, post, log a meal, record a run) with the screen it opens, or null when the app has no such action (most shops and restaurants have none: browsing is the main thing). LOOP builds the navigation, loading, feedback, gestures and transitions from this analysis and its UX library, so plan screens that fit those patterns.
- Each tab points to the screen it opens (its index 0-5). The welcome screen is never a tab. Screens that are not tabs (detail, checkout) are reached from the others.
- Real-sounding sample content: names of places, dishes, products, people; prices in the currency of the customer's country; short labels. No lorem ipsum, no star ratings or review counts.
- Items that are people (drivers, coaches, barbers, friends, hosts, doctors) use icon "user": LOOP draws their face.
- Strings are short like real app UI: titles under 30 characters, labels under 16.

UX library LOOP designs with (choose screens and blocks that use these patterns well, follow every "avoid"):
${uxLibraryPrompt()}

Design rules (Apple Human Interface Guidelines, Material 3 and the best apps of each category):
- Every screen has one job and one main action. The main action is a "cta" at the bottom (thumb zone), never two cta on one screen.
- One label per intent: if the welcome button says "Get started", nothing else says "Start now". Buttons are verbs ("Add to basket", "Book table", "Pay 240 MAD").
- Tabs are top-level places (Home, Search, Orders, Profile), never actions. 3 to 5 tabs, each with a clear one-word label. When the app sells things, one tab is the basket or orders with icon "bag".
- A shop or food detail screen: hero, info (with price, so LOOP adds a quantity stepper), options or addons, then cta "Add to basket". A checkout: summary, fields (address, card) with realistic values, cta "Pay" with the total in its note.
- A profile or settings screen uses "profile" then "settings" or "toggles"; settings rows that are on/off have value "on" or "off" and become switches.
- Search screens are never empty: show recent or popular items below the search bar (chips + list or grid).
- Status screens (order, ride, delivery, booking) open with a confident line and use "tracker" or "map" with the person's name.
- Show the value, not the label: big numbers in stats, balance and chart; short labels under them.
- Content is specific and believable: real-sounding names, local prices, times, quantities. Never generic words like "Item 1", "Product", "Category".`;

const MAX_OUT = 3600;

function read(parsed: unknown): { value: AppPlan; note?: string } | { error: string } {
  if (!parsed || typeof parsed !== "object") return { error: "no JSON" };
  const o = parsed as Record<string, unknown>;
  const appName = typeof o.appName === "string" ? o.appName.trim().slice(0, 24) : "";
  if (!appName) return { error: "no app name" };
  const rawScreens = Array.isArray(o.screens) ? o.screens.slice(0, 6) : [];
  let dropped = 0;
  const screens = rawScreens.map((s, i) => {
    const so = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
    const blocks = (Array.isArray(so.blocks) ? so.blocks.slice(0, 8) : []).map((b) => {
      const c = cleanBlock(b);
      if (!c) dropped++;
      return c;
    }).filter((b): b is Block => !!b);
    // A welcome block is a whole screen on its own.
    const welcome = blocks.find((b) => b.type === "welcome");
    return { title: (typeof so.title === "string" ? so.title.trim() : "").slice(0, 26) || `Screen ${i + 1}`, blocks: welcome ? [welcome] : blocks.slice(0, 7) };
  }).filter((s) => s.blocks.length > 0);
  if (screens.length < 5) return { error: `only ${screens.length} usable screens` };
  const tabsRaw = Array.isArray(o.tabs) ? o.tabs.slice(0, 5) : [];
  const welcomeAt = screens.findIndex((s) => s.blocks[0]?.type === "welcome");
  const seen = new Set<number>();
  const tabs = tabsRaw.map((t) => {
    const to = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
    const screen = typeof to.screen === "number" ? Math.round(to.screen) : -1;
    const label = typeof to.label === "string" ? to.label.trim().slice(0, 12) : "";
    if (!label || screen < 0 || screen >= screens.length || screen === welcomeAt || seen.has(screen)) return null;
    seen.add(screen);
    return { label, icon: typeof to.icon === "string" ? to.icon : "grid", screen };
  }).filter((t): t is { label: string; icon: string; screen: number } => !!t);
  const uxRaw = (o.ux && typeof o.ux === "object" ? o.ux : {}) as Record<string, unknown>;
  const fq = (uxRaw.frequent && typeof uxRaw.frequent === "object" ? uxRaw.frequent : null) as Record<string, unknown> | null;
  const fqScreen = fq && typeof fq.screen === "number" ? Math.round(fq.screen) : -1;
  const frequent = fq && typeof fq.label === "string" && fq.label.trim() && fqScreen >= 0 && fqScreen < screens.length && fqScreen !== welcomeAt
    ? { label: fq.label.trim().slice(0, 20), icon: typeof fq.icon === "string" ? fq.icon : "plus", screen: fqScreen }
    : undefined;
  const ux: PlannerUx = {
    ...((BUSINESSES as readonly string[]).includes(String(uxRaw.business)) ? { business: String(uxRaw.business) } : {}),
    ...((TONES as readonly string[]).includes(String(uxRaw.tone)) ? { tone: String(uxRaw.tone) } : {}),
    ...(frequent ? { frequent } : {}),
  };
  return {
    value: { appName, tagline: typeof o.tagline === "string" ? o.tagline.trim().slice(0, 80) : "", tabs: tabs.length >= 2 ? tabs : [], ux, screens },
    note: dropped ? `${dropped} blocks dropped` : undefined,
  };
}

/** Plans the app. Returns null when no provider gave a usable plan (the caller falls back to LOOP v1). */
export async function planApp(opts: { idea: string; refName?: string | null; archetype: { name: string; layout: string }; site?: { name: string; host: string; content: string } | null; fetcher?: typeof fetch }) {
  const hints = hintsPrompt(hintsFor(opts.idea, opts.refName));
  const lang = languageOf(opts.idea);
  const darija = DARIJA.filter(([re]) => re.test(opts.idea)).map(([, g]) => g);
  const user = [
    `Customer's idea:\n${opts.idea}`,
    opts.refName ? `The customer picked uniDev's ${opts.refName} design as a reference.` : "",
    opts.site ? `This app is for an existing business: ${opts.site.name} (${opts.site.host}). Use "${opts.site.name}" as appName. Fill the screens with the real things from their website below: their products, dishes, services, collections, places, opening hours and prices in their currency. Don't invent other brands. Keep the language of the website.\n\nTheir website:\n${opts.site.content.slice(0, 5000)}` : "",
    darija.length ? `The idea is in Moroccan Darija. Words: ${darija.join("; ")}.` : "",
    hints,
    `Suggested layout style (use it unless the request or a named reference calls for another): ${opts.archetype.name}. ${opts.archetype.layout}`,
    lang ? `Write every string in ${lang}.` : "Write every string in the language the idea is written in (Darija in Latin letters stays Darija in Latin letters).",
  ].filter(Boolean).join("\n\n");
  const r = await askModels({ system: SYSTEM, user, maxTokens: MAX_OUT, timeoutMs: 60_000, read, fetcher: opts.fetcher });
  return { plan: r.value, source: r.source, ms: r.ms, usage: r.usage, notes: r.notes, blockTypes: BLOCK_TYPES.length };
}
