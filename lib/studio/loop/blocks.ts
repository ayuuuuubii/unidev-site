/**
 * LOOP engine v2, blocks. The planning model describes each screen as a list of blocks from this catalogue; LOOP
 * checks every block and draws it as HTML. The look (archetype, shape, elevation, density, palette, fonts, icons)
 * changes how the same blocks are drawn, so two apps with the same blocks still look different.
 */
import type { Tokens } from "./design";
import type { IconSet } from "./icons";

export type Item = { title: string; sub: string; meta: string; badge: string; icon: string };
export type Block =
  | { type: "appbar"; title: string; left: "back" | "none"; right: string[] }
  | { type: "greeting"; small: string; title: string }
  | { type: "search"; placeholder: string }
  | { type: "chips"; items: string[]; active: number }
  | { type: "segmented"; items: string[]; active: number }
  | { type: "categories"; items: { label: string; icon: string }[] }
  | { type: "banner"; eyebrow: string; title: string; cta: string; icon: string }
  | { type: "carousel"; title: string; items: Item[] }
  | { type: "list"; title: string; style: "thumb" | "plain" | "numbered"; items: Item[] }
  | { type: "grid"; title: string; items: Item[] }
  | { type: "stats"; items: { label: string; value: string; note: string }[] }
  | { type: "balance"; label: string; value: string; note: string; actions: { label: string; icon: string }[] }
  | { type: "chart"; title: string; value: string; note: string; kind: "bars" | "line"; points: number[]; labels: string[] }
  | { type: "progress"; title: string; percent: number; label: string; note: string }
  | { type: "hero"; title: string; sub: string; badge: string; icon: string }
  | { type: "info"; title: string; sub: string; price: string; text: string; facts: [string, string][] }
  | { type: "options"; title: string; items: string[]; active: number }
  | { type: "fields"; items: [string, string][] }
  | { type: "summary"; lines: [string, string][]; total: [string, string] }
  | { type: "map"; title: string; sub: string; eta: string }
  | { type: "tracker"; title: string; steps: { label: string; time: string }[]; current: number }
  | { type: "chat"; messages: { from: "me" | "them"; text: string }[]; placeholder: string }
  | { type: "schedule"; days: { day: string; num: string }[]; active: number; slots: string[] }
  | { type: "profile"; name: string; handle: string; stats: [string, string][] }
  | { type: "settings"; items: { label: string; icon: string; value: string }[] }
  | { type: "feed"; items: { author: string; text: string; meta: string }[] }
  | { type: "player"; title: string; sub: string; progress: number }
  | { type: "cta"; label: string; note: string }
  | { type: "welcome"; eyebrow: string; title: string; text: string; cta: string; secondary: string; icon: string }
  | { type: "toggles"; title: string; items: { label: string; sub: string; on: boolean }[] }
  | { type: "addons"; title: string; items: { label: string; price: string }[] };

export const BLOCK_TYPES = ["appbar", "greeting", "search", "chips", "segmented", "categories", "banner", "carousel", "list", "grid", "stats", "balance", "chart", "progress", "hero", "info", "options", "fields", "summary", "map", "tracker", "chat", "schedule", "profile", "settings", "feed", "player", "cta", "welcome", "toggles", "addons"] as const;

/** The catalogue as the planning model reads it. */
export const CATALOGUE = `Blocks (each is {"type": ..., fields}); keep strings short like real app UI:
- appbar {title, left:"back"|"none", right:[icon]}  top bar
- greeting {small, title}  big hello on a home screen
- search {placeholder}
- chips {items:[str], active:0}  filter pills
- segmented {items:[2-3 str], active:0}  segmented control
- categories {items:[{label, icon}] 4-6}  round icon shortcuts
- banner {eyebrow, title, cta, icon}  promotion or highlight card
- carousel {title, items:[{title, sub, meta, badge, icon}] 3-5}  big picture cards side by side
- list {title, style:"thumb"|"plain"|"numbered", items:[{title, sub, meta, badge, icon}] 3-6}
- grid {title, items:[{title, sub, meta, icon}] 4}  picture tiles, 2 columns
- stats {items:[{label, value, note}] 2-4}  number tiles
- balance {label, value, note, actions:[{label, icon}] 3-4}  big amount card
- chart {title, value, note, kind:"bars"|"line", points:[6-12 numbers], labels:[str]}
- progress {title, percent:0-100, label, note}  progress ring
- hero {title, sub, badge, icon}  big picture at the top of a detail screen
- info {title, sub, price, text, facts:[[label, value]] 2-4}
- options {title, items:[str] 2-5, active:0}  sizes, variants, seats
- fields {items:[[label, value]] 2-5}  form inputs filled with sample values
- summary {lines:[[label, value]] 2-5, total:[label, value]}
- map {title, sub, eta}  map with a card on it
- tracker {title, steps:[{label, time}] 3-5, current:1}  order or trip status
- chat {messages:[{from:"me"|"them", text}] 3-6, placeholder}
- schedule {days:[{day, num}] 5-7, active:0, slots:[str] 4-8}  date and time picker
- profile {name, handle, stats:[[label, value]] 2-3}
- settings {items:[{label, icon, value}] 3-6}  grouped settings rows
- feed {items:[{author, text, meta}] 2-3}  social posts with a picture
- player {title, sub, progress:0-100}  media player
- cta {label, note}  main button pinned at the bottom (note: a total, price or short hint, may be "")
- welcome {eyebrow, title, text, cta, secondary, icon}  first-launch screen, full-screen picture; alone on its screen
- toggles {title, items:[{label, sub, on:true|false}] 2-5}  switches (notifications, privacy, preferences)
- addons {title, items:[{label, price}] 2-5}  optional extras the customer can tick (sauces, sides, insurance, gift wrap); price like "+12 MAD" or ""`;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : typeof v === "number" ? String(v) : "").slice(0, max);
const arr = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
const num = (v: unknown, lo: number, hi: number, d: number) => {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseFloat(v) : NaN;
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
const pair = (v: unknown, a = 28, b = 28): [string, string] | null => {
  const p = Array.isArray(v) ? v : v && typeof v === "object" ? [(v as Record<string, unknown>).label, (v as Record<string, unknown>).value] : null;
  if (!p) return null;
  const x = str(p[0], a), y = str(p[1], b);
  return x && y ? [x, y] : null;
};
const pairs = (v: unknown, max: number, a?: number, b?: number) => arr(v, max).map((p) => pair(p, a, b)).filter((p): p is [string, string] => !!p);
const item = (v: unknown): Item | null => {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const title = str(o.title ?? o.name, 34);
  return title ? { title, sub: str(o.sub ?? o.subtitle, 44), meta: str(o.meta ?? o.price, 18), badge: str(o.badge ?? o.tag, 16), icon: str(o.icon, 16) } : null;
};
const items = (v: unknown, max: number) => arr(v, max).map(item).filter((i): i is Item => !!i);
const strs = (v: unknown, max: number, len: number) => arr(v, max).map((s) => str(s, len)).filter(Boolean);

/** Checks one block from the model; returns null when it can't be drawn. */
export function cleanBlock(raw: unknown): Block | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const t = str(o.type, 20);
  switch (t) {
    case "appbar": { const title = str(o.title, 26); return { type: t, title, left: o.left === "back" ? "back" : "none", right: strs(o.right, 2, 16) }; }
    case "greeting": { const title = str(o.title, 48); return title ? { type: t, small: str(o.small, 36), title } : null; }
    case "search": return { type: t, placeholder: str(o.placeholder, 36) || "…" };
    case "chips": case "segmented": { const it = strs(o.items, t === "chips" ? 6 : 3, 20); return it.length >= 2 ? { type: t, items: it, active: num(o.active, 0, it.length - 1, 0) } : null; }
    case "categories": { const it = arr(o.items, 6).map((x) => (x && typeof x === "object" ? { label: str((x as Record<string, unknown>).label, 12), icon: str((x as Record<string, unknown>).icon, 16) } : null)).filter((x): x is { label: string; icon: string } => !!x?.label); return it.length >= 3 ? { type: t, items: it } : null; }
    case "banner": { const title = str(o.title, 56); return title ? { type: t, eyebrow: str(o.eyebrow, 24), title, cta: str(o.cta, 20), icon: str(o.icon, 16) } : null; }
    case "carousel": case "grid": { const it = items(o.items, t === "grid" ? 4 : 5); return it.length >= (t === "grid" ? 2 : 2) ? { type: t, title: str(o.title, 30), items: it } : null; }
    case "list": { const it = items(o.items, 6); return it.length >= 2 ? { type: t, title: str(o.title, 30), style: o.style === "plain" || o.style === "numbered" ? o.style : "thumb", items: it } : null; }
    case "stats": { const it = arr(o.items, 4).map((x) => (x && typeof x === "object" ? { label: str((x as Record<string, unknown>).label, 18), value: str((x as Record<string, unknown>).value, 12), note: str((x as Record<string, unknown>).note, 20) } : null)).filter((x): x is { label: string; value: string; note: string } => !!x?.label && !!x.value); return it.length >= 2 ? { type: t, items: it } : null; }
    case "balance": { const value = str(o.value, 16); return value ? { type: t, label: str(o.label, 24), value, note: str(o.note, 30), actions: arr(o.actions, 4).map((x) => (x && typeof x === "object" ? { label: str((x as Record<string, unknown>).label, 12), icon: str((x as Record<string, unknown>).icon, 16) } : null)).filter((x): x is { label: string; icon: string } => !!x?.label) } : null; }
    case "chart": { const pts = arr(o.points, 12).map((p) => num(p, -1e9, 1e9, NaN)).filter((p) => Number.isFinite(p)); return pts.length >= 3 ? { type: t, title: str(o.title, 28), value: str(o.value, 16), note: str(o.note, 30), kind: o.kind === "line" ? "line" : "bars", points: pts, labels: strs(o.labels, 12, 5) } : null; }
    case "progress": return { type: t, title: str(o.title, 28), percent: num(o.percent, 0, 100, 64), label: str(o.label, 14), note: str(o.note, 40) };
    case "hero": return { type: t, title: str(o.title, 40), sub: str(o.sub, 44), badge: str(o.badge, 16), icon: str(o.icon, 16) };
    case "info": { const title = str(o.title, 40); return title ? { type: t, title, sub: str(o.sub, 48), price: str(o.price, 16), text: str(o.text, 220), facts: pairs(o.facts, 4, 14, 16) } : null; }
    case "options": { const it = strs(o.items, 5, 16); return it.length >= 2 ? { type: t, title: str(o.title, 24), items: it, active: num(o.active, 0, it.length - 1, 0) } : null; }
    case "fields": { const it = pairs(o.items, 5, 24, 36); return it.length >= 1 ? { type: t, items: it } : null; }
    case "summary": { const lines = pairs(o.lines, 5, 26, 14); const total = pair(o.total, 18, 14); return lines.length || total ? { type: t, lines, total: total ?? ["", ""] } : null; }
    case "map": return { type: t, title: str(o.title, 32), sub: str(o.sub, 40), eta: str(o.eta, 14) };
    case "tracker": { const steps = arr(o.steps, 5).map((x) => (x && typeof x === "object" ? { label: str((x as Record<string, unknown>).label, 30), time: str((x as Record<string, unknown>).time, 12) } : null)).filter((x): x is { label: string; time: string } => !!x?.label); return steps.length >= 2 ? { type: t, title: str(o.title, 32), steps, current: num(o.current, 0, steps.length - 1, 1) } : null; }
    case "chat": { const m = arr(o.messages, 6).map((x) => (x && typeof x === "object" ? { from: (x as Record<string, unknown>).from === "me" ? "me" as const : "them" as const, text: str((x as Record<string, unknown>).text, 160) } : null)).filter((x): x is { from: "me" | "them"; text: string } => !!x?.text); return m.length >= 2 ? { type: t, messages: m, placeholder: str(o.placeholder, 30) || "…" } : null; }
    case "schedule": { const days = arr(o.days, 7).map((x) => (x && typeof x === "object" ? { day: str((x as Record<string, unknown>).day, 4), num: str((x as Record<string, unknown>).num, 3) } : null)).filter((x): x is { day: string; num: string } => !!x?.num); return days.length >= 3 ? { type: t, days, active: num(o.active, 0, days.length - 1, 0), slots: strs(o.slots, 8, 8) } : null; }
    case "profile": { const name = str(o.name, 28); return name ? { type: t, name, handle: str(o.handle, 32), stats: pairs(o.stats, 3, 12, 8) } : null; }
    case "settings": { const it = arr(o.items, 6).map((x) => (x && typeof x === "object" ? { label: str((x as Record<string, unknown>).label, 26), icon: str((x as Record<string, unknown>).icon, 16), value: str((x as Record<string, unknown>).value, 14) } : null)).filter((x): x is { label: string; icon: string; value: string } => !!x?.label); return it.length >= 2 ? { type: t, items: it } : null; }
    case "feed": { const it = arr(o.items, 3).map((x) => (x && typeof x === "object" ? { author: str((x as Record<string, unknown>).author, 24), text: str((x as Record<string, unknown>).text, 120), meta: str((x as Record<string, unknown>).meta, 20) } : null)).filter((x): x is { author: string; text: string; meta: string } => !!x?.author); return it.length ? { type: t, items: it } : null; }
    case "player": { const title = str(o.title, 32); return title ? { type: t, title, sub: str(o.sub, 32), progress: num(o.progress, 0, 100, 38) } : null; }
    case "cta": { const label = str(o.label, 24); return label ? { type: t, label, note: str(o.note, 16) } : null; }
    case "toggles": { const it = arr(o.items, 5).map((x) => (x && typeof x === "object" ? { label: str((x as Record<string, unknown>).label, 28), sub: str((x as Record<string, unknown>).sub, 44), on: (x as Record<string, unknown>).on === true || (x as Record<string, unknown>).on === "true" } : null)).filter((x): x is { label: string; sub: string; on: boolean } => !!x?.label); return it.length >= 2 ? { type: t, title: str(o.title, 28), items: it } : null; }
    case "addons": { const it = arr(o.items, 5).map((x) => (x && typeof x === "object" ? { label: str((x as Record<string, unknown>).label, 28), price: str((x as Record<string, unknown>).price, 14) } : typeof x === "string" ? { label: str(x, 28), price: "" } : null)).filter((x): x is { label: string; price: string } => !!x?.label); return it.length >= 2 ? { type: t, title: str(o.title, 28), items: it } : null; }
    case "welcome": { const title = str(o.title, 56); return title ? { type: t, eyebrow: str(o.eyebrow, 24), title, text: str(o.text, 150), cta: str(o.cta, 22), secondary: str(o.secondary, 28), icon: str(o.icon, 16) } : null; }
    default: return null;
  }
}

/** Every icon concept the blocks of an app ask for (to fetch them in one go). */
export function iconsUsed(screens: { blocks: Block[] }[], extra: string[]) {
  const out = new Set(extra);
  const add = (s: string) => s && out.add(s);
  for (const sc of screens) for (const b of sc.blocks) {
    if ("icon" in b) add(b.icon);
    if (b.type === "appbar") b.right.forEach(add);
    if (b.type === "categories" || b.type === "balance") (b.type === "categories" ? b.items : b.actions).forEach((i) => add(i.icon));
    if (b.type === "settings") b.items.forEach((i) => add(i.icon));
    if (b.type === "carousel" || b.type === "list" || b.type === "grid") b.items.forEach((i) => add(i.icon));
  }
  return [...out];
}

/* ---------- drawing ---------- */

export type Shape = "sharp" | "soft" | "round" | "pill";
export type Elevation = "flat" | "outlined" | "soft" | "layered" | "hard";
export type Density = "compact" | "regular" | "airy";
/** The customer's logo; on a small chip when its colours would vanish into the app's background. */
function logoTag(look: LookV2): string {
  if (!look.logo) return "";
  const img = `<img class="wel-logo" src="${esc(look.logo)}" alt="">`;
  if (look.logoTone === "light" && !look.dark) return `<span class="wel-logo-chip" style="background:var(--ink)">${img}</span>`;
  if (look.logoTone === "dark" && look.dark) return `<span class="wel-logo-chip" style="background:#fff">${img}</span>`;
  return img;
}

export type LookV2 = { tokens: Tokens; archetype: string; shape: Shape; elevation: Elevation; density: Density; dark: boolean; palette: string; fonts: string; seed: number; icons: IconSet; subject: string; doodle?: (text: string) => string | null; peep?: (name: string) => string; artName?: string; photo?: (label: string) => string | null; logo?: string; logoTone?: "light" | "dark" };
/**
 * Bottom navigation, built from knobs rather than presets (LOOP's UX library picks them, see ux.ts): `float` for a
 * floating rounded bar, `labels` always / only on the open tab / none, `indicator` for how the open tab is marked,
 * `center` for a raised main-action button, `blur` for a translucent bar.
 */
export type NavSpec = { float: boolean; labels: "always" | "active" | "none"; indicator: "pill" | "fill" | "dot" | "line" | "none"; center: boolean; blur: boolean };
/** Older plans named a style; each maps to knobs. */
export const NAV_STYLES = ["classic", "pill", "expand", "center"] as const;
export type NavStyle = (typeof NAV_STYLES)[number];
export function navSpecOf(style: NavStyle): NavSpec {
  return style === "pill" ? { float: true, labels: "always", indicator: "pill", center: false, blur: true }
    : style === "expand" ? { float: true, labels: "active", indicator: "fill", center: false, blur: true }
    : style === "center" ? { float: false, labels: "always", indicator: "none", center: true, blur: true }
    : { float: false, labels: "always", indicator: "none", center: false, blur: true };
}
export type Nav = { detail: string; checkout: string; done: string; home: string; tabs: { label: string; icon: string; target: string }[]; spec?: NavSpec; style?: NavStyle; feel?: Record<string, string>; action?: { label: string; icon: string; target: string } };
export type ScreenSpec = { id: string; title: string; tab: number | null; blocks: Block[] };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function iconOf(look: LookV2, concept: string, size = 22) {
  const svg = look.icons.svg[concept] ?? look.icons.svg[look.subject] ?? look.icons.svg.grid ?? "";
  return svg.replace("<svg ", `<svg class="ic" width="${size}" height="${size}" aria-hidden="true" `);
}

/** A drawn picture standing in for a photo: two-tone light, soft shapes and the subject's icon. */
function pic(look: LookV2, label: string, concept: string, cls = "pic") {
  // Website -> app: the customer's own photos (checked https picture addresses, no quotes or brackets in them).
  const photo = look.photo?.(label);
  if (photo) return `<div class="${cls} has-photo" style="background:color-mix(in srgb, var(--primary) 12%, #fff) center/cover no-repeat url('${photo}')"></div>`;
  let h = 0;
  for (let i = 0; i < label.length; i++) h = (h * 31 + label.charCodeAt(i)) >>> 0;
  h = (h + look.seed) >>> 0;
  const t = look.tokens;
  const a = h % 3 === 0 ? t.accent : t.primary, b = h % 3 === 0 ? t.primary : h % 3 === 1 ? t.accent : t.surface;
  const ang = h % 360, x = 15 + (h % 60), y = 10 + ((h >> 3) % 60);
  return `<div class="${cls}" style="background:radial-gradient(120% 90% at ${x}% ${y}%, color-mix(in srgb, ${b} 70%, #fff) 0%, transparent 55%),linear-gradient(${ang}deg, color-mix(in srgb, ${a} 85%, #000) 0%, color-mix(in srgb, ${a} 55%, ${t.surface}) 100%)"><span class="pic-ic">${iconOf(look, concept || look.subject, 34)}</span></div>`;
}

const go = (id: string) => (id ? ` data-goto="${id}"` : "");
const sw = (on: boolean, label: string) => `<span class="sw${on ? " on" : ""}" role="switch" aria-checked="${on}" aria-label="${esc(label)}"><i></i></span>`;

function blockHtml(b: Block, look: LookV2, nav: Nav, self: string): string {
  const I = (c: string, s?: number) => iconOf(look, c, s);
  switch (b.type) {
    case "appbar":
      return `<div class="bar">${b.left === "back" ? `<a class="iconbtn" href="#"${go(nav.home === self ? "" : nav.home)} aria-label="Back">${I("back")}</a>` : `<span class="bar-sp"></span>`}<h2>${esc(b.title)}</h2><span class="bar-r">${b.right.length ? b.right.map((r) => `<span class="iconbtn"${r === "bag" || r === "cart" ? ' data-ui="cart"' : r === "filter" ? ' data-ui="filter"' : ""} role="button" aria-label="${esc(r)}">${I(r)}</span>`).join("") : `<span class="bar-sp"></span>`}</span></div>`;
    case "greeting":
      return `<div class="greet">${b.small ? `<p class="muted">${esc(b.small)}</p>` : ""}<h1>${esc(b.title)}</h1></div>`;
    case "search":
      return `<label class="search">${I("search", 20)}<input type="search" placeholder="${esc(b.placeholder)}" aria-label="${esc(b.placeholder)}"><span class="search-f" role="button" aria-label="Filters">${I("filter", 18)}</span></label>`;
    case "chips":
      return `<div class="chips">${b.items.map((c, i) => `<span class="chip${i === b.active ? " on" : ""}">${esc(c)}</span>`).join("")}</div>`;
    case "segmented":
      return `<div class="seg">${b.items.map((c, i) => `<span${i === b.active ? ' class="on"' : ""}>${esc(c)}</span>`).join("")}</div>`;
    case "categories":
      return `<div class="cats">${b.items.map((c) => `<span class="cat"><span class="cat-ic">${I(c.icon, 24)}</span><span class="cat-l">${esc(c.label)}</span></span>`).join("")}</div>`;
    case "banner":
      return `<div class="banner card"><div class="banner-t">${b.eyebrow ? `<p class="eyebrow">${esc(b.eyebrow)}</p>` : ""}<h3>${esc(b.title)}</h3>${b.cta ? `<span class="btn sm"${go(nav.detail)}>${esc(b.cta)}</span>` : ""}</div>${(() => { const d = look.doodle?.(`${b.title} ${b.eyebrow}`); return d ? `<div class="banner-art">${d}</div>` : pic(look, b.title, b.icon, "pic banner-pic"); })()}</div>`;
    case "carousel":
      return `<section class="sec">${b.title ? `<div class="sec-h"><h2>${esc(b.title)}</h2><span class="sec-go">${I("right", 18)}</span></div>` : ""}<div class="carousel">${b.items.map((it) => `<a class="ccard card" href="#"${go(nav.detail)}>${pic(look, it.title, it.icon, "pic ccard-pic")}${it.badge ? `<span class="badge">${esc(it.badge)}</span>` : ""}<div class="ccard-b"><h3>${esc(it.title)}</h3>${it.sub ? `<p class="muted">${esc(it.sub)}</p>` : ""}${it.meta ? `<p class="meta">${esc(it.meta)}</p>` : ""}</div></a>`).join("")}</div></section>`;
    case "list": {
      const style = look.archetype === "magazine" || look.archetype === "editorial" ? (b.style === "plain" ? "plain" : b.style === "thumb" && look.archetype === "magazine" ? "numbered" : b.style) : b.style;
      return `<section class="sec">${b.title ? `<div class="sec-h"><h2>${esc(b.title)}</h2></div>` : ""}<div class="list card">${b.items.map((it, i) => `<a class="row" href="#"${go(nav.detail)}>${style === "thumb" && it.icon === "user" && look.peep ? `<span class="thumb peep">${look.peep(it.title)}</span>` : style === "thumb" ? pic(look, it.title, it.icon, "pic thumb") : style === "numbered" ? `<span class="num">${String(i + 1).padStart(2, "0")}</span>` : `<span class="dot">${I(it.icon || look.subject, 20)}</span>`}<span class="grow"><h3>${esc(it.title)}</h3>${it.sub ? `<p class="muted">${esc(it.sub)}</p>` : ""}</span><span class="row-r">${it.meta ? `<b>${esc(it.meta)}</b>` : ""}${it.badge ? `<span class="badge s">${esc(it.badge)}</span>` : ""}</span></a>`).join("")}</div></section>`;
    }
    case "grid":
      return `<section class="sec">${b.title ? `<div class="sec-h"><h2>${esc(b.title)}</h2></div>` : ""}<div class="grid">${b.items.map((it) => `<a class="tile card" href="#"${go(nav.detail)}>${pic(look, it.title, it.icon, "pic tile-pic")}<div class="tile-b"><h3>${esc(it.title)}</h3>${it.sub ? `<p class="muted">${esc(it.sub)}</p>` : ""}${it.meta ? `<p class="meta">${esc(it.meta)}</p>` : ""}</div></a>`).join("")}</div></section>`;
    case "stats":
      return `<div class="stats n${b.items.length}">${b.items.map((s, i) => `<div class="stat card${i === 0 ? " lead" : ""}"><p class="muted">${esc(s.label)}</p><p class="stat-v">${esc(s.value)}</p>${s.note ? `<p class="small muted">${esc(s.note)}</p>` : ""}</div>`).join("")}</div>`;
    case "balance":
      return `<div class="balance">${b.label ? `<p class="bal-l">${esc(b.label)}</p>` : ""}<p class="bal-v">${esc(b.value)}</p>${b.note ? `<p class="bal-n">${esc(b.note)}</p>` : ""}${b.actions.length ? `<div class="bal-a">${b.actions.map((a) => `<span class="bal-act"><span class="bal-ic">${I(a.icon, 20)}</span>${esc(a.label)}</span>`).join("")}</div>` : ""}</div>`;
    case "chart": {
      const max = Math.max(...b.points), min = Math.min(0, ...b.points), span = max - min || 1;
      const graph = b.kind === "line"
        ? (() => { const w = 330, h = 110; const pts = b.points.map((p, i) => `${((i / (b.points.length - 1)) * w).toFixed(1)},${(h - ((p - min) / span) * (h - 10) - 5).toFixed(1)}`); return `<svg class="line" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="0,${h} ${pts.join(" ")} ${w},${h}" fill="color-mix(in srgb, var(--primary) 16%, transparent)" stroke="none"/><polyline points="${pts.join(" ")}" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`; })()
        : `<div class="bars">${b.points.map((p, i) => `<span style="height:${Math.max(6, ((p - min) / span) * 100).toFixed(0)}%"${i === b.points.indexOf(max) ? ' class="hi"' : ""}></span>`).join("")}</div>`;
      return `<div class="chart card"><div class="chart-h"><span>${b.title ? `<p class="muted">${esc(b.title)}</p>` : ""}<p class="stat-v">${esc(b.value)}</p></span>${b.note ? `<span class="small muted">${esc(b.note)}</span>` : ""}</div>${graph}${b.labels.length ? `<div class="chart-l">${b.labels.map((l) => `<span>${esc(l)}</span>`).join("")}</div>` : ""}</div>`;
    }
    case "progress": {
      const c = 2 * Math.PI * 46;
      return `<div class="prog card"><svg width="116" height="116" viewBox="0 0 116 116" aria-hidden="true"><circle cx="58" cy="58" r="46" fill="none" stroke="var(--line)" stroke-width="12"/><circle cx="58" cy="58" r="46" fill="none" stroke="var(--primary)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${((b.percent / 100) * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 58 58)"/></svg><span class="prog-in">${esc(b.label || `${Math.round(b.percent)}%`)}</span><div class="prog-t">${b.title ? `<h3>${esc(b.title)}</h3>` : ""}${b.note ? `<p class="muted">${esc(b.note)}</p>` : ""}</div></div>`;
    }
    case "hero":
      return `<div class="hero">${pic(look, b.title || self, b.icon, "pic hero-pic")}<div class="hero-top"><a class="iconbtn glass" href="#"${go(nav.home)} aria-label="Back">${I("back")}</a><span class="iconbtn glass" role="button" aria-label="Save" data-ui="like" data-key="${esc(b.title || self)}">${I("heart")}</span></div>${b.badge ? `<span class="badge hero-badge">${esc(b.badge)}</span>` : ""}</div>`;
    case "info":
      return `<div class="info"><div class="info-h"><span class="grow"><h1>${esc(b.title)}</h1>${b.sub ? `<p class="muted">${esc(b.sub)}</p>` : ""}</span>${b.price ? `<span class="price">${esc(b.price)}</span>` : ""}</div>${b.facts.length ? `<div class="facts">${b.facts.map(([k, v]) => `<span class="fact"><span class="muted">${esc(k)}</span><b>${esc(v)}</b></span>`).join("")}</div>` : ""}${b.text ? `<p class="body">${esc(b.text)}</p>` : ""}${b.price ? `<div class="qty-row"><span class="muted">Quantity</span><span class="qty" data-n="1" data-price="${esc(b.price)}"><button type="button" data-d="-" aria-label="Less">${I("minus", 18)}</button><b>1</b><button type="button" data-d="+" aria-label="More">${I("plus", 18)}</button></span></div>` : ""}</div>`;
    case "options":
      return `<div class="opts">${b.title ? `<h3>${esc(b.title)}</h3>` : ""}<div class="opt-row">${b.items.map((o, i) => `<span class="opt${i === b.active ? " on" : ""}">${esc(o)}</span>`).join("")}</div></div>`;
    case "fields":
      return `<div class="fields">${b.items.map(([k, v]) => `<label class="field"><span class="field-l">${esc(k)}</span><input value="${esc(v)}" aria-label="${esc(k)}"></label>`).join("")}</div>`;
    case "summary":
      return `<div class="sum card">${b.lines.map(([k, v]) => `<div class="sum-l"><span class="muted">${esc(k)}</span><span>${esc(v)}</span></div>`).join("")}${b.total[0] ? `<div class="sum-t"><span>${esc(b.total[0])}</span><b>${esc(b.total[1])}</b></div>` : ""}</div>`;
    case "map":
      return `<div class="map"><svg class="map-bg" viewBox="0 0 350 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="350" height="260" fill="color-mix(in srgb, var(--primary) 7%, var(--surface))"/><path d="M-10 70 Q120 40 200 110 T360 90M-10 190 Q90 150 180 200 T360 170M60 -10 Q80 120 40 270M250 -10 Q230 130 290 270" stroke="var(--line)" stroke-width="14" fill="none"/><path d="M70 205 C120 170 150 150 190 120 S260 70 285 60" stroke="var(--primary)" stroke-width="4" fill="none" stroke-dasharray="2 8" stroke-linecap="round"/><circle cx="70" cy="205" r="9" fill="var(--ink)"/><circle cx="285" cy="60" r="11" fill="var(--primary)"/><circle cx="285" cy="60" r="4" fill="var(--surface)"/></svg><div class="map-card card"><span class="grow"><h3>${esc(b.title)}</h3>${b.sub ? `<p class="muted">${esc(b.sub)}</p>` : ""}</span>${b.eta ? `<span class="eta">${esc(b.eta)}</span>` : ""}</div></div>`;
    case "tracker":
      return `<div class="track card">${b.title ? `<h3>${esc(b.title)}</h3>` : ""}${b.steps.map((s, i) => `<div class="step${i < b.current ? " done" : i === b.current ? " now" : ""}"><span class="step-d">${i < b.current ? I("check", 14) : ""}</span><span class="grow">${esc(s.label)}</span><span class="muted small">${esc(s.time)}</span></div>`).join("")}</div>`;
    case "chat":
      return `<div class="chat">${b.messages.map((m) => `<p class="bub ${m.from}">${esc(m.text)}</p>`).join("")}</div>`;
    case "schedule":
      return `<div class="sched"><div class="days">${b.days.map((d, i) => `<span class="day${i === b.active ? " on" : ""}"><small>${esc(d.day)}</small><b>${esc(d.num)}</b></span>`).join("")}</div>${b.slots.length ? `<div class="slots">${b.slots.map((s, i) => `<span class="slot${i === 1 ? " on" : ""}">${esc(s)}</span>`).join("")}</div>` : ""}</div>`;
    case "profile": {
      const ini = b.name.split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase();
      return `<div class="prof"><span class="avatar${look.peep ? " peep" : ""}">${look.peep ? look.peep(b.name) : esc(ini)}</span><h2>${esc(b.name)}</h2>${b.handle ? `<p class="muted">${esc(b.handle)}</p>` : ""}${b.stats.length ? `<div class="prof-s">${b.stats.map(([k, v]) => `<span><b>${esc(v)}</b><small class="muted">${esc(k)}</small></span>`).join("")}</div>` : ""}</div>`;
    }
    case "settings":
      return `<div class="list card set">${b.items.map((s) => (/^(on|off|true|false)$/i.test(s.value) ? `<div class="row"><span class="dot">${I(s.icon || "settings", 20)}</span><span class="grow"><h3>${esc(s.label)}</h3></span>${sw(/^(on|true)$/i.test(s.value), s.label)}</div>` : `<div class="row"><span class="dot">${I(s.icon || "settings", 20)}</span><span class="grow"><h3>${esc(s.label)}</h3></span>${s.value ? `<span class="muted small">${esc(s.value)}</span>` : ""}<span class="muted">${I("right", 18)}</span></div>`)).join("")}</div>`;
    case "feed":
      return `<div class="feed">${b.items.map((p) => `<div class="post"><div class="post-h"><span class="avatar s${look.peep ? " peep" : ""}">${look.peep ? look.peep(p.author) : esc(p.author.slice(0, 1).toUpperCase())}</span><b>${esc(p.author)}</b>${p.meta ? `<span class="muted small">${esc(p.meta)}</span>` : ""}</div>${pic(look, p.text, look.subject, "pic post-pic")}<p>${esc(p.text)}</p></div>`).join("")}</div>`;
    case "player":
      return `<div class="player">${pic(look, b.title, "music", "pic cover")}<h2>${esc(b.title)}</h2>${b.sub ? `<p class="muted">${esc(b.sub)}</p>` : ""}<div class="pbar"><span style="width:${b.progress}%"></span></div><div class="pctl"><span>${I("back", 26)}</span><span class="pplay">${I("play", 28)}</span><span>${I("right", 26)}</span></div></div>`;
    case "toggles":
      return `<section class="sec">${b.title ? `<div class="sec-h"><h2>${esc(b.title)}</h2></div>` : ""}<div class="list card set">${b.items.map((it) => `<div class="row"><span class="grow"><h3>${esc(it.label)}</h3>${it.sub ? `<p class="muted">${esc(it.sub)}</p>` : ""}</span>${sw(it.on, it.label)}</div>`).join("")}</div></section>`;
    case "addons":
      return `<section class="sec">${b.title ? `<div class="sec-h"><h2>${esc(b.title)}</h2><span class="muted small">Optional</span></div>` : ""}<div class="list card">${b.items.map((it) => `<div class="row addon" role="checkbox" aria-checked="false" data-price="${esc(it.price)}"><span class="tick">${I("check", 14)}</span><span class="grow"><h3>${esc(it.label)}</h3></span>${it.price ? `<span class="muted small">${esc(it.price)}</span>` : ""}</div>`).join("")}</div></section>`;
    case "cta":
      return "";
    case "welcome":
      return "";
  }
}

const RADII: Record<Shape, [number, number, number]> = { sharp: [2, 4, 6], soft: [8, 12, 16], round: [14, 20, 28], pill: [12, 22, 999] };
const SHADOWS: Record<Elevation, [string, string]> = {
  flat: ["none", "none"],
  outlined: ["0 0 0 1px var(--line)", "0 0 0 1.5px var(--ink)"],
  soft: ["0 1px 2px color-mix(in srgb, var(--ink) 6%, transparent), 0 8px 24px -6px color-mix(in srgb, var(--ink) 12%, transparent)", "0 16px 40px -10px color-mix(in srgb, var(--ink) 24%, transparent)"],
  layered: ["0 1px 1px color-mix(in srgb, var(--ink) 5%, transparent), 0 4px 12px -2px color-mix(in srgb, var(--ink) 9%, transparent)", "0 4px 10px color-mix(in srgb, var(--ink) 8%, transparent), 0 22px 44px -12px color-mix(in srgb, var(--ink) 22%, transparent)"],
  hard: ["3px 3px 0 var(--ink)", "5px 5px 0 var(--ink)"],
};
const GAPS: Record<Density, [number, number]> = { compact: [12, 16], regular: [18, 20], airy: [24, 22] };

function css(look: LookV2) {
  const t = look.tokens;
  const [r1, r2, r3] = RADII[look.shape];
  const [s1, s2] = SHADOWS[look.elevation];
  const [gap, pad] = GAPS[look.density];
  const border = look.elevation === "flat" || look.elevation === "soft" || look.elevation === "layered" ? "1px solid var(--line)" : look.elevation === "hard" ? "1.5px solid var(--ink)" : "0";
  return `
:root{--bg:${t.bg};--surface:${t.surface};--ink:${t.ink};--muted:${t.muted};--primary:${t.primary};--on-primary:${t.onPrimary};--accent:${t.accent};--line:${t.line};--r1:${r1}px;--r2:${r2}px;--r3:${r3}px;--sh1:${s1};--sh2:${s2};--gap:${gap}px;--pad:${pad}px;--bd:${border};--display:'${t.displayFont}',system-ui,sans-serif;--text:'${t.textFont}',system-ui,sans-serif}
*{box-sizing:border-box;margin:0;padding:0}
body{width:390px;height:844px;overflow:hidden;background:var(--bg);color:var(--ink);font-family:var(--text);font-size:15px;line-height:1.4;position:relative;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
.ic{display:block;flex:none}
h1,h2,h3{font-family:var(--display);letter-spacing:-.015em;line-height:1.15}
h1{font-size:30px;font-weight:700;letter-spacing:-.025em}h2{font-size:20px;font-weight:700;letter-spacing:-.02em}h3{font-size:15.5px;font-weight:600}
input{font:inherit;color:inherit;background:none;border:0;outline:0;min-width:0;width:100%}input::placeholder{color:var(--muted);opacity:1}input[type=search]::-webkit-search-cancel-button{display:none}
:focus-visible{outline:2px solid var(--primary);outline-offset:2px}
p{overflow-wrap:anywhere}
.muted{color:var(--muted)}.small{font-size:12.5px}
.status{position:absolute;top:0;left:0;right:0;height:54px;display:flex;align-items:center;justify-content:space-between;padding:14px 30px 0 34px;font-size:15px;font-weight:600;z-index:6}
.status .sys{display:flex;gap:6px;align-items:center}.status .sb-bars{display:flex;gap:2px;align-items:flex-end;height:11px}.status .sb-bars i{width:3px;background:currentColor;border-radius:1px}
.status .bat{width:24px;height:12px;border:1.5px solid currentColor;border-radius:4px;padding:1.5px}.status .bat b{display:block;height:100%;width:72%;background:currentColor;border-radius:1.5px}
.home-ind{position:absolute;bottom:8px;left:50%;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:var(--ink);opacity:.85;z-index:7}
.page{position:absolute;top:54px;left:0;right:0;bottom:34px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;padding:4px var(--pad) 20px;display:flex;flex-direction:column;gap:var(--gap)}.page::-webkit-scrollbar{display:none}.page>*{flex-shrink:0}
.page.hero-on{top:0}.page.hero-on .hero{margin-top:-4px}
.page.tabs-on{bottom:92px}.page.cta-on{bottom:118px}.page.tabs-on.cta-on{bottom:170px}.page.chat-on{bottom:96px}.page.tabs-on.chat-on{bottom:154px}
.card{background:var(--surface);border:var(--bd);border-radius:var(--r2);box-shadow:var(--sh1)}
.bar{display:flex;align-items:center;justify-content:space-between;min-height:52px;position:sticky;top:-4px;z-index:5;flex:none;margin:0 calc(var(--pad) * -1);padding:0 var(--pad);background:color-mix(in srgb, var(--bg) 88%, transparent);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);transition:box-shadow .2s ease}
.u-scrolled .bar{box-shadow:0 .5px 0 var(--line)}
.bar h2{position:absolute;left:calc(var(--pad) + 56px);right:calc(var(--pad) + 56px);text-align:center;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bar-r{display:flex;gap:8px}.bar-sp{width:44px;height:44px}
.iconbtn{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--surface);border:1px solid var(--line);flex:none}
.iconbtn.glass{background:color-mix(in srgb, var(--surface) 78%, transparent);border:0;backdrop-filter:blur(8px)}
.greet{display:flex;flex-direction:column;gap:2px}.greet h1{font-size:26px}
.search{display:flex;align-items:center;gap:10px;height:50px;padding:0 6px 0 14px;border-radius:var(--r3);background:var(--surface);border:1px solid var(--line);color:var(--muted);flex:none}
.search span:not(.search-f){flex:1}.search-f{width:38px;height:38px;border-radius:calc(var(--r3) - 4px);display:grid;place-items:center;background:var(--primary);color:var(--on-primary)}
.chips{display:flex;gap:8px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;scroll-padding:0 var(--pad);margin:0 calc(var(--pad) * -1);padding:0 var(--pad);flex:none}
.chip{flex:none;height:36px;padding:0 15px;border-radius:min(var(--r3),18px);border:1px solid var(--line);background:var(--surface);display:flex;align-items:center;font-size:13.5px;font-weight:500;white-space:nowrap}
.chip.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.seg{display:flex;padding:4px;border-radius:var(--r2);background:color-mix(in srgb, var(--ink) 7%, var(--surface));flex:none}
.seg span{flex:1;text-align:center;height:36px;display:grid;place-items:center;border-radius:calc(var(--r2) - 3px);font-size:13.5px;font-weight:600;color:var(--muted)}
.seg span.on{background:var(--surface);color:var(--ink);box-shadow:0 1px 3px rgb(0 0 0 / .12)}
.cats{display:flex;gap:12px;flex:none;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;scroll-padding:0 var(--pad);margin:0 calc(var(--pad) * -1);padding:0 var(--pad)}
.cat{flex:none;display:flex;flex-direction:column;align-items:center;gap:6px;width:62px;font-size:12px;font-weight:500;text-align:center}
.cat-ic{width:56px;height:56px;border-radius:var(--r3);display:grid;place-items:center;background:color-mix(in srgb, var(--primary) 12%, var(--surface));color:var(--primary);border:var(--bd)}
.cat-l{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:64px}
.banner{display:flex;align-items:stretch;overflow:hidden;min-height:128px;flex:none;background:var(--primary);color:var(--on-primary);border:0}
.banner-t{flex:1;padding:16px;display:flex;flex-direction:column;gap:6px;justify-content:center}.banner h3{font-size:18px}
.eyebrow{font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;opacity:.85}
.banner .btn.sm{align-self:flex-start;background:var(--on-primary);color:var(--primary)}
.banner-pic{width:120px;border-radius:0}
.banner-art{width:136px;flex:none;display:grid;place-items:center;padding:8px;background:color-mix(in srgb, var(--primary) 9%, #fff)}.banner-art svg{width:100%;height:100%;max-height:112px;display:block}
.peep{background:color-mix(in srgb, var(--primary) 16%, #fff);overflow:hidden;padding:0}.peep svg{width:100%;height:100%;display:block}
.thumb.peep{border-radius:50%;display:block}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;height:54px;border-radius:min(var(--r3),27px);background:var(--primary);color:var(--on-primary);font-weight:700;font-size:16px;width:100%}
.btn.sm{height:34px;width:auto;padding:0 14px;font-size:13px;border-radius:min(var(--r3),17px)}
.btn.ghost{background:transparent;color:inherit;border:1px solid currentColor}
.pic{position:relative;overflow:hidden;border-radius:var(--r2);color:#fff}
.pic-ic{position:absolute;inset:0;display:grid;place-items:center;opacity:.9}.pic-ic .ic{filter:drop-shadow(0 2px 6px rgb(0 0 0 / .25))}
.sec{display:flex;flex-direction:column;gap:12px;flex:none}.sec-h{display:flex;align-items:center;justify-content:space-between}.sec-go{color:var(--muted)}
.carousel{display:flex;gap:12px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;scroll-padding:0 var(--pad);scroll-snap-type:x mandatory;margin:0 calc(var(--pad) * -1);padding:2px var(--pad) 6px}
.chips::-webkit-scrollbar,.cats::-webkit-scrollbar,.carousel::-webkit-scrollbar{display:none}.ccard{scroll-snap-align:start;flex:none;width:228px;overflow:hidden;position:relative}
.ccard-pic{height:132px;border-radius:0}.ccard-b{padding:10px 12px 12px;display:flex;flex-direction:column;gap:2px}
.ccard-b h3,.ccard-b p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.meta{font-weight:700;font-size:13.5px;color:var(--ink)}
.badge{position:absolute;top:10px;left:10px;height:24px;padding:0 9px;border-radius:min(var(--r3),12px);background:var(--surface);color:var(--ink);font-size:11.5px;font-weight:700;display:inline-flex;align-items:center}
.badge.s{position:static;background:color-mix(in srgb, var(--accent) 28%, var(--surface));height:20px;font-size:10.5px}
.list{display:flex;flex-direction:column;padding:2px 14px}
.row{display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--line);min-height:60px}.row:last-child{border-bottom:0}
.row .grow{flex:1;min-width:0}.row h3,.row .grow p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.row .grow p{font-size:13px}
.row-r{display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:14px;flex:none}
.thumb{width:54px;height:54px;flex:none;border-radius:var(--r1)}.thumb .pic-ic .ic{width:24px;height:24px}
.num{font-family:var(--display);font-size:22px;font-weight:700;color:var(--primary);width:34px;flex:none}
.dot{width:40px;height:40px;border-radius:var(--r2);display:grid;place-items:center;background:color-mix(in srgb, var(--primary) 11%, var(--surface));color:var(--primary);flex:none}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.tile{overflow:hidden}.tile-pic{height:112px;border-radius:0}.tile-b{padding:9px 11px 11px}.tile-b h3,.tile-b p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tile-b p{font-size:12.5px}
.stats{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;flex:none}.stats.n3{grid-template-columns:repeat(3,1fr)}
.stat{padding:13px 14px;display:flex;flex-direction:column;gap:3px}.stat p:first-child{font-size:12.5px}
.stat-v{font-family:var(--display);font-size:24px;font-weight:700;letter-spacing:-.02em;line-height:1.1}
.balance{border-radius:var(--r3);padding:20px;background:linear-gradient(135deg, var(--primary), color-mix(in srgb, var(--primary) 60%, var(--accent)));color:var(--on-primary);display:flex;flex-direction:column;gap:4px;flex:none;box-shadow:var(--sh2)}
.bal-l{font-size:13px;opacity:.85}.bal-v{font-family:var(--display);font-size:38px;font-weight:700;letter-spacing:-.03em;line-height:1.1}.bal-n{font-size:13px;opacity:.85}
.bal-a{display:flex;justify-content:space-between;margin-top:14px}.bal-act{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;font-weight:600;width:70px;text-align:center}
.bal-ic{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb, var(--on-primary) 18%, transparent)}
.chart{padding:14px 16px;display:flex;flex-direction:column;gap:10px;flex:none}.chart-h{display:flex;justify-content:space-between;align-items:flex-start}
.bars{height:110px;display:flex;align-items:flex-end;gap:7px}.bars span{flex:1;border-radius:min(var(--r1),6px) min(var(--r1),6px) 2px 2px;background:color-mix(in srgb, var(--primary) 30%, var(--surface))}.bars span.hi{background:var(--primary)}
.line{width:100%;height:110px;display:block}
.chart-l{display:flex;justify-content:space-between;font-size:11px;color:var(--muted)}
.prog{display:flex;align-items:center;gap:16px;padding:14px;position:relative;flex:none}.prog-in{position:absolute;left:14px;width:116px;text-align:center;font-family:var(--display);font-weight:700;font-size:20px}.prog-t{display:flex;flex-direction:column;gap:4px}
.hero{position:relative;margin:-58px calc(var(--pad) * -1) 0;flex:none}.hero-pic{height:330px;border-radius:0 0 min(var(--r3),32px) min(var(--r3),32px)}.hero-pic .pic-ic .ic{width:64px;height:64px}
.hero-top{position:absolute;top:58px;left:var(--pad);right:var(--pad);display:flex;justify-content:space-between}
.hero-badge{top:auto;bottom:14px;left:var(--pad)}
.info{display:flex;flex-direction:column;gap:12px;flex:none}.info-h{display:flex;gap:12px;align-items:flex-start}.info-h .grow{flex:1;min-width:0}.info h1{font-size:25px}
.price{font-family:var(--display);font-size:22px;font-weight:700;color:var(--primary);white-space:nowrap}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px}.fact{flex:1;display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:var(--r2);background:var(--surface);border:1px solid var(--line);font-size:12.5px;min-width:0}.fact b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.body{color:var(--muted);font-size:14.5px;line-height:1.5}
.opts{display:flex;flex-direction:column;gap:8px;flex:none}.opt-row{display:flex;gap:8px;flex-wrap:wrap}
.opt{min-width:54px;height:42px;padding:0 14px;border-radius:var(--r2);border:1.5px solid var(--line);display:grid;place-items:center;font-weight:600;font-size:14px;background:var(--surface)}.opt.on{border-color:var(--primary);background:color-mix(in srgb, var(--primary) 10%, var(--surface));color:var(--primary)}
.fields{display:flex;flex-direction:column;gap:10px;flex:none}
.field{background:var(--surface);border:1px solid var(--line);border-radius:var(--r2);padding:9px 14px;min-height:60px;display:flex;flex-direction:column;justify-content:center;gap:1px;transition:border-color .18s ease,box-shadow .18s ease}.field-l{font-size:12px;color:var(--muted);font-weight:500}.field input{font-weight:600;font-size:15.5px;padding:0}
.field:focus-within{border-color:var(--primary);box-shadow:0 0 0 4px color-mix(in srgb, var(--primary) 14%, transparent)}.search:focus-within{border-color:var(--primary)}
.sw{width:51px;height:31px;border-radius:16px;background:color-mix(in srgb, var(--ink) 16%, var(--surface));position:relative;flex:none}.sw i{position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgb(0 0 0 / .2);transition:transform .24s cubic-bezier(.23,1,.32,1)}.sw.on{background:var(--primary)}.sw.on i{transform:translateX(20px)}
.qty-row{display:flex;align-items:center;justify-content:space-between;padding-top:2px}.qty{display:flex;align-items:center;gap:4px;padding:4px;border-radius:999px;background:var(--surface);border:1px solid var(--line)}.qty button{width:36px;height:36px;border-radius:50%;border:0;background:color-mix(in srgb, var(--primary) 12%, var(--surface));color:var(--primary);display:grid;place-items:center}.qty b{min-width:28px;text-align:center;font-family:var(--display);font-size:17px}
.addon{cursor:pointer}.tick{width:24px;height:24px;border-radius:50%;border:2px solid var(--line);display:grid;place-items:center;color:transparent;flex:none;transition:background-color .18s ease,border-color .18s ease}.addon.on .tick{background:var(--primary);border-color:var(--primary);color:var(--on-primary)}
.comp-in{padding:0}
.sum{padding:6px 16px;flex:none}.sum-l{display:flex;justify-content:space-between;padding:9px 0;font-size:14px;border-bottom:1px solid var(--line)}
.sum-t{display:flex;justify-content:space-between;align-items:center;padding:12px 0 8px;font-weight:600}.sum-t b{font-family:var(--display);font-size:22px}
.map{position:relative;height:300px;margin:0 calc(var(--pad) * -1);flex:none}.map-bg{width:100%;height:100%;display:block}
.map-card{position:absolute;left:var(--pad);right:var(--pad);bottom:12px;padding:14px 16px;display:flex;align-items:center;gap:12px;box-shadow:var(--sh2)}.map-card .grow{flex:1;min-width:0}
.eta{font-family:var(--display);font-weight:700;font-size:18px;color:var(--primary);white-space:nowrap}
.track{padding:14px 16px;display:flex;flex-direction:column;gap:4px;flex:none}.track h3{margin-bottom:6px}
.step{display:flex;align-items:center;gap:12px;padding:8px 0;position:relative;font-size:14.5px}
.step-d{width:24px;height:24px;border-radius:50%;border:2px solid var(--line);display:grid;place-items:center;flex:none;background:var(--surface)}
.step.done .step-d{background:var(--primary);border-color:var(--primary);color:var(--on-primary)}.step.now .step-d{border-color:var(--primary);box-shadow:0 0 0 5px color-mix(in srgb, var(--primary) 18%, transparent)}.step.now{font-weight:700}
.step .grow{flex:1}
.chat{display:flex;flex-direction:column;gap:10px}
.bub{max-width:80%;padding:10px 14px;border-radius:var(--r3);font-size:14.5px;line-height:1.45}
.bub.them{background:var(--surface);border:1px solid var(--line);align-self:flex-start;border-bottom-left-radius:6px}
.bub.me{background:var(--primary);color:var(--on-primary);align-self:flex-end;border-bottom-right-radius:6px}
.composer{position:absolute;left:var(--pad);right:var(--pad);bottom:44px;height:52px;border-radius:min(var(--r3),26px);background:var(--surface);border:1px solid var(--line);display:flex;align-items:center;padding:0 6px 0 16px;color:var(--muted);z-index:5}
.tabs-on .composer{bottom:102px}
.comp-in{flex:1}.comp-b{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--primary);color:var(--on-primary)}
.sched{display:flex;flex-direction:column;gap:14px;flex:none}.days{display:flex;gap:8px}
.day{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 0;border-radius:var(--r2);border:1px solid var(--line);background:var(--surface)}.day small{font-size:11.5px;color:var(--muted)}.day b{font-size:17px}
.day.on{background:var(--primary);border-color:var(--primary);color:var(--on-primary)}.day.on small{color:inherit;opacity:.85}
.slots{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.slot{height:40px;border-radius:var(--r1);border:1px solid var(--line);display:grid;place-items:center;font-size:13.5px;font-weight:600;background:var(--surface)}.slot.on{border:1.5px solid var(--primary);color:var(--primary)}
.prof{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;padding-top:6px;flex:none}
.avatar{width:84px;height:84px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb, var(--primary) 18%, var(--surface));color:var(--primary);font-family:var(--display);font-size:28px;font-weight:700;margin-bottom:6px}
.avatar.s{width:34px;height:34px;font-size:14px;margin:0}
.prof-s{display:flex;gap:28px;margin-top:10px}.prof-s span{display:flex;flex-direction:column}.prof-s b{font-family:var(--display);font-size:19px}
.set .row{min-height:54px}
.feed{display:flex;flex-direction:column;gap:16px}.post{display:flex;flex-direction:column;gap:8px}.post-h{display:flex;align-items:center;gap:8px;font-size:14px}.post-h .muted{margin-left:auto}
.post-pic{height:210px}.post p{font-size:14px}
.player{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;flex:none}.cover{width:290px;height:290px;margin-bottom:12px;box-shadow:var(--sh2)}.cover .pic-ic .ic{width:72px;height:72px}
.pbar{width:100%;height:5px;border-radius:3px;background:var(--line);margin-top:14px}.pbar span{display:block;height:100%;border-radius:3px;background:var(--primary)}
.pctl{display:flex;align-items:center;justify-content:center;gap:36px;margin-top:14px}.pplay{width:68px;height:68px;border-radius:50%;display:grid;place-items:center;background:var(--primary);color:var(--on-primary)}
.ctabar{position:absolute;left:0;right:0;bottom:34px;padding:16px var(--pad) 10px;display:flex;align-items:center;gap:14px;background:linear-gradient(color-mix(in srgb, var(--bg) 0%, transparent), var(--bg) 30%);z-index:5}
.btn{box-shadow:inset 0 1px 0 rgb(255 255 255 / .18), 0 6px 16px -6px color-mix(in srgb, var(--primary) 55%, transparent)}
.tabs-on .ctabar{bottom:92px}
/* bottom navigation knobs (ux.ts): nf = floating, lb-* = labels, in-* = open-tab marker, solid = no blur */
.tabs.nf{left:16px;right:16px;bottom:26px;height:66px;padding:0 8px;border-radius:min(33px,calc(var(--r3) + 10px));border:.5px solid color-mix(in srgb, var(--ink) 8%, transparent);background:color-mix(in srgb, var(--surface) 80%, transparent);box-shadow:0 12px 32px -8px color-mix(in srgb, var(--ink) 28%, transparent),0 2px 6px color-mix(in srgb, var(--ink) 6%, transparent);align-items:center}
.tabs.nf a{min-height:52px}.tabs.nf .tab-l{font-size:10.5px}
.tabs.solid{background:var(--surface);-webkit-backdrop-filter:none;backdrop-filter:none}
.tabs.in-none .pill{background:none!important}
.tabs.in-pill a[aria-current="page"] .pill{background:color-mix(in srgb, var(--primary) 14%, transparent);animation:nav-in .4s cubic-bezier(.34,1.56,.64,1)}
.tabs.in-fill a[aria-current="page"] .pill{background:var(--primary);color:var(--on-primary);animation:nav-in .4s cubic-bezier(.34,1.56,.64,1)}
.tabs.in-dot a{position:relative}.tabs.in-dot .pill{background:none!important}.tabs.in-dot a[aria-current="page"]::after{content:"";position:absolute;bottom:4px;width:5px;height:5px;border-radius:50%;background:var(--primary);animation:nav-in .35s cubic-bezier(.34,1.56,.64,1)}
.tabs.in-dot.lb-always a[aria-current="page"]::after{bottom:auto;top:2px}
.tabs.in-line a{position:relative}.tabs.in-line .pill{background:none!important}.tabs.in-line a[aria-current="page"]::before{content:"";position:absolute;top:0;width:28px;height:3px;border-radius:0 0 3px 3px;background:var(--primary);animation:nav-line .3s cubic-bezier(.23,1,.32,1)}
.tabs.nf.in-line a[aria-current="page"]::before{top:4px;border-radius:3px}
.tabs.lb-none .tab-l{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.tabs.lb-none .pill{height:40px}
.tabs.lb-active{justify-content:space-between;padding-left:10px;padding-right:10px}.tabs.lb-active a{flex:none;flex-direction:row;gap:0;padding:0 12px;height:48px;min-height:48px;border-radius:24px;color:var(--muted)}
.tabs.lb-active .pill{width:auto;height:auto;background:none!important;animation:none!important}.tabs.lb-active .tab-l{max-width:0;opacity:0;overflow:hidden;font-size:14px;font-weight:700;transition:max-width .35s cubic-bezier(.23,1,.32,1),opacity .2s ease,margin .35s ease}
.tabs.lb-active a[aria-current="page"]{background:var(--primary);color:var(--on-primary)!important;animation:nav-grow .45s cubic-bezier(.23,1,.32,1)}.tabs.lb-active a[aria-current="page"] .tab-l{max-width:110px;opacity:1;margin-left:8px;animation:nav-label .45s cubic-bezier(.23,1,.32,1)}
.tabs.lb-active:not(.nf){align-items:flex-start;padding-top:10px}
@keyframes nav-in{from{transform:scale(.6);opacity:0}}@keyframes nav-grow{from{padding:0 12px;background:transparent;color:var(--muted)}}@keyframes nav-label{from{max-width:0;opacity:0;margin-left:0}}@keyframes nav-line{from{width:0}}
.nav-float .page.tabs-on{bottom:0;padding-bottom:118px}.nav-float .page.tabs-on.cta-on{padding-bottom:196px}.nav-float .page.tabs-on.chat-on{padding-bottom:180px}
.nav-float .ctabar{bottom:96px;background:none}.nav-float .composer{bottom:106px}
/* centre action button: raised on a full bar, inset in a floating one */
.tabs.tabs-center{overflow:visible}.tabs .tab-fab{overflow:visible;flex:none!important;width:64px;display:grid!important;place-items:center;position:relative;background:none!important;padding:0!important}
.tabs .tab-fab span{position:absolute;top:-30px;width:60px;height:60px;border-radius:50%;display:grid;place-items:center;background:var(--primary);color:var(--on-primary);box-shadow:0 0 0 5px var(--bg),0 10px 24px -6px color-mix(in srgb, var(--primary) 70%, transparent);transition:transform .14s cubic-bezier(.23,1,.32,1)}
.tabs.nf .tab-fab span{position:static;width:50px;height:50px;box-shadow:0 8px 18px -6px color-mix(in srgb, var(--primary) 70%, transparent)}
.tabs .tab-fab:active span{transform:scale(.92)}.nav-center .ctabar{bottom:96px}
@media (prefers-reduced-motion:reduce){.tabs a,.tabs .tab-l,.tabs .pill{animation:none!important;transition:none!important}}
.ctabar .note{font-family:var(--display);font-weight:700;font-size:20px;white-space:nowrap}
.tabs{position:absolute;left:0;right:0;bottom:0;height:92px;padding:8px 8px 34px;display:flex;background:color-mix(in srgb, var(--surface) 82%, transparent);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px);border-top:.5px solid var(--line);z-index:6}
.tabs a{transition:color .15s ease}.tabs a:active .pill{transform:scale(.9)}.tabs .pill{transition:transform .12s cubic-bezier(.23,1,.32,1),background-color .2s ease}
.tabs a{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:11px;font-weight:600;color:var(--muted);min-height:48px;white-space:nowrap;overflow:hidden}
.tabs a[aria-current="page"]{color:var(--primary)}
.tabs .pill{display:grid;place-items:center;width:56px;height:30px;border-radius:15px}
.wel{position:absolute;inset:0;display:flex;flex-direction:column}
.wel-logo-chip{align-self:flex-start;display:inline-flex;padding:8px 12px;border-radius:12px}.wel-logo-chip .wel-logo{align-self:auto;max-width:none;width:auto}.wel-logo{height:30px;width:auto;max-width:62%;object-fit:contain;object-position:left center;align-self:flex-start}.has-photo .pic-ic{display:none}
.wel-pic{flex:1;border-radius:0}
.wel-art{flex:1 1 0;min-height:0;display:flex;padding:64px 24px 34px;background:color-mix(in srgb, var(--primary) 11%, #fff)}.wel-art svg{width:100%;height:100%;display:block}.wel-pic .pic-ic .ic{width:84px;height:84px}
.wel-b{padding:26px var(--pad) 50px;display:flex;flex-direction:column;gap:12px;background:var(--bg);border-radius:min(var(--r3),32px) min(var(--r3),32px) 0 0;margin-top:calc(min(var(--r3),32px) * -1);position:relative}
.wel-b h1{font-size:32px;letter-spacing:-.03em}
.wel-b>*{animation:wel-up .6s cubic-bezier(.23,1,.32,1) both}.wel-b>*:nth-child(2){animation-delay:.06s}.wel-b>*:nth-child(3){animation-delay:.12s}.wel-b>*:nth-child(4){animation-delay:.18s}.wel-b>*:nth-child(5){animation-delay:.24s}.wel-b>*:nth-child(6){animation-delay:.3s}
@keyframes wel-up{from{opacity:0;transform:translateY(14px)}}.wel-pic,.wel-art{animation:wel-zoom 1.2s cubic-bezier(.23,1,.32,1) both}@keyframes wel-zoom{from{transform:scale(1.06)}}
@media (prefers-reduced-motion:reduce){.wel-b>*,.wel-pic,.wel-art{animation:none}}.wel-b .btn{margin-top:8px}.wel-b .link{text-align:center;font-weight:600;padding:6px}
/* archetypes */
.a-editorial .card,.a-magazine .card{box-shadow:none}
.a-editorial .list,.a-magazine .list{background:none;border:0;border-radius:0;padding:0}
.a-editorial h1,.a-magazine h1{font-size:32px;font-weight:600}
.a-editorial .ccard{width:260px}
.a-magazine .num{font-size:30px;width:44px}
.a-magazine .greet h1{font-size:34px;line-height:1.05}
.a-bento .stats{grid-template-columns:repeat(2,1fr)}.a-bento .stat.lead{grid-row:span 2;justify-content:flex-end;background:var(--primary);color:var(--on-primary);border:0}.a-bento .stat.lead .muted{color:inherit;opacity:.8}.a-bento .stat.lead .stat-v{font-size:34px}
.a-bento .grid .tile:first-child{grid-column:span 2}.a-bento .grid .tile:first-child .tile-pic{height:140px}
.a-immersive .ccard{width:250px;height:250px}.a-immersive .ccard-pic{position:absolute;inset:0;height:auto}.a-immersive .ccard-b{position:absolute;left:0;right:0;bottom:0;padding:40px 14px 14px;background:linear-gradient(transparent, rgb(0 0 0 / .72));color:#fff}.a-immersive .ccard-b .muted,.a-immersive .ccard-b .meta{color:#fff;opacity:.9}
.a-immersive .hero-pic{height:390px}
.a-utility .list{padding:0 14px}.a-utility h1{font-size:24px}.a-utility .greet h1{font-size:24px}.a-utility .banner{min-height:104px}
.a-dashboard .stat-v{font-size:27px}.a-dashboard .chart{box-shadow:var(--sh2)}
.a-conversational .bub{font-size:15px}
.a-playful .btn{box-shadow:0 4px 0 color-mix(in srgb, var(--primary) 60%, #000)}.a-playful .cat-ic{border-radius:50%}.a-playful h1{font-weight:800}
.a-sheet .map{height:420px}
/* Android */
[data-os="android"] .status{padding:12px 24px 0 26px;font-size:14px;font-weight:500}
[data-os="android"] .bar h2{position:static;text-align:left;margin-left:8px;font-size:20px;flex:1}
[data-os="android"] .iconbtn:not(.glass){width:48px;height:48px;border:0;background:transparent}
[data-os="android"] .btn{border-radius:999px;height:56px}
[data-os="android"] .tabs{height:96px;padding-top:12px;background:color-mix(in srgb, var(--primary) 7%, var(--surface));border-top:0}
[data-os="android"] .tabs a{font-size:12px;font-weight:500;color:var(--ink)}
[data-os="android"] .tabs a[aria-current="page"] .pill{background:color-mix(in srgb, var(--primary) 20%, var(--surface))}
[data-os="android"] .tabs a[aria-current="page"]{font-weight:700;color:var(--ink)}
[data-os="android"] .tabs.nf{height:66px;padding-top:0;background:color-mix(in srgb, var(--surface) 86%, var(--primary) 6%);border:0}
[data-os="android"] .home-ind{width:108px;margin-left:-54px;height:4px}
[data-os="android"] h1,[data-os="android"] h2{letter-spacing:0}
`;
}

const STATUS = `<div class="status" aria-hidden="true"><span>9:41</span><span class="sys"><span class="sb-bars"><i style="height:5px"></i><i style="height:7px"></i><i style="height:9px"></i><i style="height:11px"></i></span><span class="bat"><b></b></span></span></div>`;

function head(look: LookV2, title: string) {
  const t = look.tokens;
  const fam = (f: string) => f.trim().replace(/ /g, "+");
  const fonts = t.displayFont === t.textFont ? `family=${fam(t.displayFont)}:wght@400;500;600;700;800` : `family=${fam(t.displayFont)}:wght@500;600;700;800&family=${fam(t.textFont)}:wght@400;500;600;700`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fonts}&display=swap"><style>${css(look)}</style></head>`;
}

/** Draws one screen of the app. */
export function renderScreen(sc: ScreenSpec, look: LookV2, nav: Nav, ctaTarget: string): string {
  const cls = `a-${look.archetype}`;
  const welcome = sc.blocks.find((b): b is Extract<Block, { type: "welcome" }> => b.type === "welcome");
  if (welcome) {
    const art = look.photo ? null : look.doodle?.(`${welcome.title} ${welcome.text} ${welcome.eyebrow}`);
    const body = `<div class="wel">${art ? `<div class="wel-art">${art}</div>` : pic(look, welcome.title, welcome.icon || look.subject, "pic wel-pic")}<div class="wel-b">${logoTag(look)}${welcome.eyebrow ? `<p class="eyebrow" style="color:var(--primary)">${esc(welcome.eyebrow)}</p>` : ""}<h1>${esc(welcome.title)}</h1>${welcome.text ? `<p class="muted">${esc(welcome.text)}</p>` : ""}<a class="btn" href="#"${go(nav.home)}>${esc(welcome.cta || "→")}</a>${welcome.secondary ? `<a class="link" href="#"${go(nav.home)}>${esc(welcome.secondary)}</a>` : ""}</div></div>`;
    return `${head(look, sc.title)}<body class="${cls}">${STATUS.replace('class="status"', 'class="status" style="color:#fff"')}${body}<div class="home-ind" aria-hidden="true"></div></body></html>`;
  }
  const cta = sc.blocks.find((b): b is Extract<Block, { type: "cta" }> => b.type === "cta");
  const hasChat = sc.blocks.some((b) => b.type === "chat");
  const tabsOn = sc.tab !== null && nav.tabs.length >= 2;
  const pageCls = ["page", sc.blocks[0]?.type === "hero" ? "hero-on" : "", tabsOn ? "tabs-on" : "", cta && !hasChat ? "cta-on" : "", hasChat ? "chat-on" : ""].filter(Boolean).join(" ");
  const blocks = sc.blocks.filter((b) => b.type !== "cta").map((b) => blockHtml(b, look, nav, sc.id)).join("");
  const chat = sc.blocks.find((b): b is Extract<Block, { type: "chat" }> => b.type === "chat");
  const composer = chat ? `<div class="composer"><input class="comp-in" placeholder="${esc(chat.placeholder)}" aria-label="${esc(chat.placeholder)}"><span class="comp-b" role="button" aria-label="Send" data-ui="send">${iconOf(look, "send", 18)}</span></div>` : "";
  const ctaHtml = cta && !hasChat ? `<div class="ctabar">${cta.note ? `<span class="note">${esc(cta.note)}</span>` : ""}<a class="btn" href="#" data-ui="cta"${go(ctaTarget)}>${esc(cta.label)}</a></div>` : "";
  const spec: NavSpec = nav.spec ?? navSpecOf(nav.style ?? "classic");
  const floating = tabsOn && spec.float;
  const tab = (t: Nav["tabs"][number], i: number) => `<a href="#"${t.icon === "bag" || t.icon === "cart" ? ' data-ui="cart"' : ""}${go(t.target)}${i === sc.tab ? ' aria-current="page"' : ""} aria-label="${esc(t.label)}"><span class="pill">${iconOf(look, t.icon, 22)}</span><span class="tab-l">${esc(t.label)}</span></a>`;
  const items = nav.tabs.map(tab);
  if (tabsOn && spec.center) {
    const a = nav.action ?? { label: "New", icon: "plus", target: nav.detail };
    items.splice(Math.ceil(items.length / 2), 0, `<a href="#" class="tab-fab" data-ui="fab"${go(a.target === sc.id ? "" : a.target)} aria-label="${esc(a.label)}"><span>${iconOf(look, a.icon || "plus", 26)}</span></a>`);
  }
  const tabsHtml = tabsOn ? `<nav class="tabs${spec.float ? " nf" : ""} lb-${spec.labels} in-${spec.indicator}${spec.blur ? "" : " solid"}${spec.center ? " tabs-center" : ""}" aria-label="Main">${items.join("")}</nav>` : "";
  return `${head(look, sc.title)}<body class="${cls}${tabsOn ? " tabs-on" : ""}${floating ? " nav-float" : ""}${tabsOn && spec.center ? " nav-center" : ""}"${Object.entries(nav.feel ?? {}).map(([k, v]) => ` data-${k.replace(/[^a-z]/g, "")}="${esc(v)}"`).join("")}>${STATUS}<main class="${pageCls}">${blocks}</main>${composer}${ctaHtml}${tabsHtml}<div class="home-ind" aria-hidden="true"></div></body></html>`;
}
