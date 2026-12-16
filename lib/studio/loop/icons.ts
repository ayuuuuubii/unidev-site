import "server-only";
import { rpc } from "@/lib/library/core";

/**
 * LOOP engine, icons. Icons come from the uniDev library (public.library_icons: Lucide, Tabler, Phosphor), one set
 * per app so every screen matches. If the library can't be reached, a small built-in set keeps the screens whole.
 */

/** Concept → [lucide, tabler, phosphor] names. The planning model only uses these concept names. */
export const ICON_NAMES: Record<string, [string, string, string]> = {
  home: ["house", "home", "house"], search: ["search", "search", "magnifying-glass"], cart: ["shopping-cart", "shopping-cart", "shopping-cart"],
  bag: ["shopping-bag", "shopping-bag", "bag"], user: ["user", "user", "user"], heart: ["heart", "heart", "heart"], bell: ["bell", "bell", "bell"],
  map: ["map", "map", "map-trifold"], pin: ["map-pin", "map-pin", "map-pin"], clock: ["clock", "clock", "clock"], card: ["credit-card", "credit-card", "credit-card"],
  wallet: ["wallet", "wallet", "wallet"], chart: ["chart-column", "chart-bar", "chart-bar"], chat: ["message-circle", "message-circle", "chat-circle"],
  calendar: ["calendar", "calendar", "calendar-blank"], play: ["play", "player-play", "play"], settings: ["settings", "settings", "gear"], plus: ["plus", "plus", "plus"],
  star: ["star", "star", "star"], bolt: ["zap", "bolt", "lightning"], gift: ["gift", "gift", "gift"], ticket: ["ticket", "ticket", "ticket"],
  plane: ["plane", "plane", "airplane"], bed: ["bed-double", "bed", "bed"], car: ["car", "car", "car"], bike: ["bike", "bike", "bicycle"],
  food: ["utensils", "tools-kitchen-2", "fork-knife"], cup: ["coffee", "coffee", "coffee"], leaf: ["leaf", "leaf", "leaf"], book: ["book-open", "book", "book-open"],
  camera: ["camera", "camera", "camera"], music: ["music", "music", "music-note"], shield: ["shield-check", "shield-check", "shield-check"],
  send: ["send", "send", "paper-plane-tilt"], receipt: ["receipt", "receipt", "receipt"], filter: ["sliders-horizontal", "adjustments-horizontal", "sliders-horizontal"],
  tag: ["tag", "tag", "tag"], dumbbell: ["dumbbell", "barbell", "barbell"], sparkle: ["sparkles", "sparkles", "sparkle"], doc: ["file-text", "file-text", "file-text"],
  back: ["chevron-left", "chevron-left", "caret-left"], right: ["chevron-right", "chevron-right", "caret-right"], more: ["ellipsis", "dots", "dots-three"],
  share: ["share-2", "share", "share-network"], grid: ["layout-grid", "layout-grid", "squares-four"], list: ["list", "list", "list"], check: ["check", "check", "check"],
  mic: ["mic", "microphone", "microphone"], phone: ["phone", "phone", "phone"], mail: ["mail", "mail", "envelope"], globe: ["globe", "world", "globe"],
  lock: ["lock", "lock", "lock"], truck: ["truck", "truck", "truck"], store: ["store", "building-store", "storefront"], fire: ["flame", "flame", "fire"],
  trophy: ["trophy", "trophy", "trophy"], building: ["building", "building", "buildings"], sun: ["sun", "sun", "sun"], moon: ["moon", "moon", "moon"],
  drop: ["droplet", "droplet", "drop"], pill: ["pill", "pill", "pill"], paw: ["paw-print", "paw", "paw-print"], scissors: ["scissors", "scissors", "scissors"],
  school: ["graduation-cap", "school", "graduation-cap"], briefcase: ["briefcase", "briefcase", "briefcase"], video: ["video", "video", "video-camera"],
  image: ["image", "photo", "image"], download: ["download", "download", "download-simple"], up: ["arrow-up-right", "arrow-up-right", "arrow-up-right"],
  down: ["arrow-down-left", "arrow-down-left", "arrow-down-left"], swap: ["arrow-left-right", "arrows-exchange", "arrows-left-right"], refresh: ["refresh-cw", "refresh", "arrows-clockwise"],
  close: ["x", "x", "x"], minus: ["minus", "minus", "minus"], eye: ["eye", "eye", "eye"], flag: ["flag", "flag", "flag"], target: ["target", "target", "target"],
};
export const ICON_CONCEPTS = Object.keys(ICON_NAMES);

const SETS = [
  { prefix: "lucide", name: "Lucide", index: 0 },
  { prefix: "tabler", name: "Tabler Icons", index: 1 },
  { prefix: "ph", name: "Phosphor", index: 2 },
] as const;

/** Built-in fallback (Lucide-style 24px strokes). */
const LOCAL: Record<string, string> = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>', cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h2l2.5 11h11L21 7H6.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>', back: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', check: '<path d="m5 12 5 5 9-10"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>', map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>', wallet: '<path d="M4 7h15a1 1 0 0 1 1 1v11H5a1 1 0 0 1-1-1z"/><path d="M4 7l12-3v3"/><circle cx="16" cy="13" r="1"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', chat: '<path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.2-4.6A8 8 0 1 1 21 12z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  play: '<path d="M7 4v16l13-8z"/>', send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>', plane: '<path d="M10.5 21 13 13l7-1.5a1.5 1.5 0 0 0 0-3L13 7 10.5 3H8.5l1.5 5-5 1L3 6.5H1.5L3 12l-1.5 5.5H3L5 15l5 1-1.5 5z"/>',
  food: '<path d="M4 3v8a3 3 0 0 0 6 0V3M7 3v18M17 3c-2 2-3 4-3 7h3v11"/>', sparkle: '<path d="M12 3 14 9l6 2-6 2-2 6-2-6-6-2 6-2z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>', more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', up: '<path d="M7 17 17 7M8 7h9v9"/>', down: '<path d="M17 7 7 17M16 17H7V8"/>',
};

export type IconSet = { prefix: string; name: string; svg: Record<string, string> };

const wrapLocal = (body: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

/** Fetches the icons an app uses from the library, in the set chosen by the seed. Never throws. */
export async function iconSetFor(concepts: string[], seed: number): Promise<IconSet> {
  const set = SETS[seed % SETS.length]!;
  const wanted = [...new Set(concepts.filter((c) => ICON_NAMES[c]))].slice(0, 40);
  const svg: Record<string, string> = {};
  const found = await Promise.all(
    wanted.map(async (concept) => {
      const name = ICON_NAMES[concept]![set.index];
      const r = await rpc<{ items: { name: string; body: string; width: number; height: number }[] }>("library_icons", { p: { q: name, prefix: set.prefix, limit: 5 } }).catch(() => ({ items: [] as { name: string; body: string; width: number; height: number }[] }));
      const hit = r.items?.find((i) => i.name === name);
      return hit ? ([concept, `<svg viewBox="0 0 ${hit.width} ${hit.height}">${hit.body}</svg>`] as const) : null;
    }),
  );
  let fromLibrary = 0;
  for (const f of found) if (f) { svg[f[0]] = f[1]; fromLibrary++; }
  for (const c of wanted) if (!svg[c]) svg[c] = wrapLocal(LOCAL[c] ?? LOCAL.grid!);
  return { prefix: fromLibrary ? set.prefix : "local", name: fromLibrary ? set.name : "LOOP built-in", svg };
}

/** Same icons without the library (tests, or when the database is down). */
export function localIconSet(concepts: string[]): IconSet {
  const svg: Record<string, string> = {};
  for (const c of new Set(concepts)) svg[c] = wrapLocal(LOCAL[c] ?? LOCAL.grid!);
  return { prefix: "local", name: "LOOP built-in", svg };
}
