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
  if (ref) setAttachment(null);
  try {
    if (ref) sessionStorage.setItem(REF_KEY, ref.id);
    else sessionStorage.removeItem(REF_KEY);
  } catch {}
  window.dispatchEvent(new CustomEvent(REF_EVENT, { detail: ref }));
}

/** Save a prompt for /studio/new opened from another page (for example the library's "Use in my app"). */
export function presetPrompt(prompt: string) {
  try { sessionStorage.setItem(PROMPT_KEY, prompt); } catch {}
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

/*
 * The customer's own reference (a screenshot of a design they like, or a frame taken from a video). It is resized
 * in the browser to a JPEG of at most 1280px, kept in this tab like the prompt, and sent to the AI as an image.
 * One reference at a time: picking one of our designs clears it, and attaching one clears our design.
 */
export type Attachment = { name: string; kind: "image" | "video"; data: string; mediaType: "image/jpeg" };
const ATTACH_KEY = "studio-attachment";
export const ATTACH_EVENT = "unidev:attachment";
let attachCache: { raw: string | null; value: Attachment | null } = { raw: null, value: null };

export function readAttachment(): Attachment | null {
  try {
    const raw = sessionStorage.getItem(ATTACH_KEY);
    if (raw !== attachCache.raw) attachCache = { raw, value: raw ? (JSON.parse(raw) as Attachment) : null };
    return attachCache.value;
  } catch { return null; }
}

export function setAttachment(a: Attachment | null) {
  if (a && readReference()) setReference(null);
  try {
    if (a) sessionStorage.setItem(ATTACH_KEY, JSON.stringify(a));
    else sessionStorage.removeItem(ATTACH_KEY);
  } catch {}
  window.dispatchEvent(new CustomEvent(ATTACH_EVENT, { detail: a }));
}

/** Turns an image or video file into a JPEG (max 1280px side); for a video, a frame from its first seconds. */
export async function fileToAttachment(file: File): Promise<Attachment> {
  const video = file.type.startsWith("video/");
  if (!video && !file.type.startsWith("image/")) throw new Error("Choose an image or a video.");
  if (file.size > (video ? 200 : 20) * 1024 * 1024) throw new Error(video ? "Videos up to 200 MB." : "Images up to 20 MB.");
  const url = URL.createObjectURL(file);
  try {
    let source: CanvasImageSource, w: number, h: number;
    if (video) {
      const v = document.createElement("video");
      v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
      await new Promise<void>((ok, ko) => { v.onloadedmetadata = () => ok(); v.onerror = () => ko(new Error("This video can't be read here. Try an MP4 or a screenshot.")); });
      v.currentTime = Math.min(1, (v.duration || 2) / 2);
      await new Promise<void>((ok) => { v.onseeked = () => ok(); });
      source = v; w = v.videoWidth; h = v.videoHeight;
    } else {
      const img = new Image();
      img.src = url;
      await img.decode().catch(() => { throw new Error("This image can't be read. Try a PNG or JPEG."); });
      source = img; w = img.naturalWidth; h = img.naturalHeight;
    }
    if (!w || !h) throw new Error("This file has no picture to use.");
    const k = Math.min(1, 1280 / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(source, 0, 0, c.width, c.height);
    const data = c.toDataURL("image/jpeg", 0.85).split(",")[1]!;
    return { name: file.name.slice(0, 80), kind: video ? "video" : "image", data, mediaType: "image/jpeg" };
  } finally {
    URL.revokeObjectURL(url);
  }
}
