/**
 * The starter outline: before anything is generated, the board shows six screen names picked from a local template
 * that fits the idea (food, fitness, shop…). It is not the AI's plan and says so. The customer can rename screens; only
 * a renamed outline is passed to the AI, once, as a line in the brief. Kept per tab in sessionStorage, tied to the idea,
 * so it survives sign-up in the same tab.
 */
const TEMPLATES = {
  food: ["Welcome", "Menu", "Search", "Item", "Basket & checkout", "Orders"],
  fitness: ["Welcome", "Today", "Workouts", "Workout", "Log activity", "Profile"],
  shop: ["Welcome", "Shop", "Category", "Product", "Bag & checkout", "Account"],
  bank: ["Welcome", "Accounts", "Activity", "Transaction", "Send money", "Settings"],
  travel: ["Welcome", "Search trips", "Results", "Trip details", "Booking", "My trips"],
  booking: ["Welcome", "Services", "Browse", "Service details", "Book a time", "My bookings"],
  ai: ["Welcome", "Chat", "Conversations", "Answer", "Voice mode", "Settings"],
  general: ["Welcome", "Home", "Browse", "Detail", "Main form", "Profile"],
} as const;

type Kind = keyof typeof TEMPLATES;

const WORDS: [Kind, RegExp][] = [
  ["food", /\b(food|restaurant|snack|pizza|burger|caf[eé]|coffee|menu|delivery|bakery|sushi|livraison|resto)\b/i],
  ["fitness", /\b(fitness|gym|workouts?|running|runners?|sport|yoga|training|coach|steps|health)\b/i],
  ["bank", /\b(bank|banking|wallet|finance|money|budget|payments?|invest|crypto|banque)\b/i],
  ["travel", /\b(travel|flights?|hotels?|trips?|airline|voyage|vacation|holiday)\b/i],
  ["booking", /\b(salon|barber|clinic|appointments?|bookings?|doctor|spa|dentist|rendez-vous|reservations?)\b/i],
  ["ai", /\b(ai|assistant|chat ?bot|chat|gpt)\b/i],
  ["shop", /\b(shop|store|fashion|clothes|clothing|coats?|jackets?|shoes|sell|boutique|e-?commerce|v[eê]tements?)\b/i],
];

/** Our six designs map to the closest template when the idea itself gives no hint. */
const BY_REF: Record<string, Kind> = { food: "food", stride: "fitness", vela: "shop", bank: "bank", flight: "travel", kora: "ai" };

export function starterOutline(idea: string, refId: string | null): string[] {
  const kind = WORDS.find(([, re]) => re.test(idea))?.[0] ?? (refId ? BY_REF[refId] : undefined) ?? "general";
  return [...TEMPLATES[kind]];
}

const KEY = "studio-outline";

/** The renamed outline saved for this idea, if any. */
export function readOutline(idea: string): string[] | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { idea?: unknown; screens?: unknown };
    if (v.idea !== idea || !Array.isArray(v.screens) || v.screens.length !== 6 || !v.screens.every((s) => typeof s === "string")) return null;
    return v.screens as string[];
  } catch {
    return null;
  }
}

export function saveOutline(idea: string, screens: string[] | null) {
  try {
    if (screens) sessionStorage.setItem(KEY, JSON.stringify({ idea, screens }));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Storage off or full: the outline just won't survive a reload.
  }
}

export const OUTLINE_MAX = 32;

/** The line added to the brief when the customer renamed screens; empty when they kept the template. */
export function outlineLine(screens: string[], template: string[]) {
  const clean = screens.map((s) => s.trim().slice(0, OUTLINE_MAX)).map((s, i) => s || template[i]!);
  if (clean.every((s, i) => s === template[i])) return "";
  return `Screens I want, in this order: ${clean.join(", ")}.`;
}
