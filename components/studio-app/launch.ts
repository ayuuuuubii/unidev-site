/**
 * The bridge between the home page and the studio: which app the customer picked as a reference, and the "launch"
 * that turns the prompt box into the studio. Browser events keep the home sections independent of each other; the
 * prompt and reference are also kept in sessionStorage so /studio/new (and sign-up) can read them back.
 */
export type RefApp = { id: string; slug: string; name: string; kind: string };

export const REF_APPS: RefApp[] = [
  { id: "bank", slug: "fennec-banking-app", name: "Fennec", kind: "Banking app" },
  { id: "food", slug: "m-snack-food-delivery-app", name: "M Snack", kind: "Food delivery app" },
  { id: "flight", slug: "wayfare-flight-booking-app", name: "Wayfare", kind: "Flight booking app" },
  { id: "kora", slug: "kora-ai-assistant-app", name: "Kora", kind: "AI assistant app" },
  { id: "stride", slug: "stride-fitness-app", name: "Stride", kind: "Fitness app" },
  { id: "vela", slug: "vela-fashion-shop-app", name: "Vela", kind: "Fashion shop app" },
];

const REF_KEY = "studio-reference";
const PROMPT_KEY = "studio-prompt";
export const REF_EVENT = "unidev:reference";
export const LAUNCH_EVENT = "unidev:launch";

export type LaunchDetail = { prompt: string; ref: RefApp | null; from: { x: number; y: number; w: number; h: number; r: number } | null };

export function refById(id: string | null | undefined) {
  return REF_APPS.find((a) => a.id === id) ?? null;
}

export function readReference() {
  try { return refById(sessionStorage.getItem(REF_KEY)); } catch { return null; }
}

export function readPrompt() {
  try { return sessionStorage.getItem(PROMPT_KEY) ?? ""; } catch { return ""; }
}

/** Pick (or clear) the reference app; every prompt box on the page hears it. */
export function setReference(ref: RefApp | null) {
  try {
    if (ref) sessionStorage.setItem(REF_KEY, ref.id);
    else sessionStorage.removeItem(REF_KEY);
  } catch {}
  window.dispatchEvent(new CustomEvent(REF_EVENT, { detail: ref }));
}

/** Save the prompt and ask the page to open the studio from this element (the prompt box). */
export function launchStudio(prompt: string, ref: RefApp | null, fromEl: HTMLElement | null) {
  try { sessionStorage.setItem(PROMPT_KEY, prompt); } catch {}
  let from: LaunchDetail["from"] = null;
  if (fromEl) {
    const b = fromEl.getBoundingClientRect();
    from = { x: b.left, y: b.top, w: b.width, h: b.height, r: parseFloat(getComputedStyle(fromEl).borderTopLeftRadius) || 24 };
  }
  window.dispatchEvent(new CustomEvent<LaunchDetail>(LAUNCH_EVENT, { detail: { prompt, ref, from } }));
}
