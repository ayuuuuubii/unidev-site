/**
 * The studio generation pipeline (generation-plan.md): brief and plan, one screen per call in parallel, a hidden
 * quality gate with at most two repairs per screen. It runs with the customer's own Anthropic key, passed in per
 * run and never stored or logged. Saving and counting happen in the API route, after a successful run.
 *
 * No "server-only" import here so a local script can run the same pipeline; only the API route imports it in the app.
 */
import type { LoopApp } from "./expo";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { creditsFor, kitPrompt, type Kit, type LibraryInfo } from "../library/kit";
import { directionPrompt, type Direction } from "../library/ai/design";

export const DEFAULT_MODEL = "claude-sonnet-5-5";
// Server-side refusal fallback: if a request is declined by a safety classifier, the API re-runs it on a fallback
// model chosen by refusal category, inside the same call.
const BETAS = ["server-side-fallback-2026-07-01"];

const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const PlanSchema = z.object({
  appName: z.string(),
  summary: z.string().describe("One line: subject, audience and the feeling the app should give"),
  assumptions: z.array(z.string()),
  direction: z.object({ name: z.string(), why: z.string() }),
  tokens: z.object({
    bg: Hex, surface: Hex, ink: Hex, muted: Hex, primary: Hex, onPrimary: Hex, accent: Hex, line: Hex,
    displayFont: z.string().describe("A Google Fonts family name"),
    textFont: z.string().describe("A Google Fonts family name"),
    radius: z.number().int().describe("Base corner radius in px"),
  }),
  signature: z.string().describe("The one signature element and where it appears"),
  tabs: z.array(z.string()).describe("3 to 5 tab bar labels"),
  screens: z
    .array(
      z.object({
        id: z.string().describe("kebab-case"),
        title: z.string(),
        tab: z.string().describe("The tab this screen belongs to, or 'none'"),
        purpose: z.string(),
        content: z.array(z.string()).describe("Content in order of importance, with real or sample copy"),
        actions: z.array(z.string()),
      }),
    )
    .describe("Exactly 6 screens"),
  platformNotes: z.string().describe("How iOS and Android differ on these screens: back, controls, type, headers"),
});
export type Plan = z.infer<typeof PlanSchema>;

const AuditSchema = z.object({ pass: z.boolean(), issues: z.array(z.string()) });

export type Screen = { id: string; title: string; html: string; repairs: number; issues: string[] };
export type Reference = { name: string; kind: string; own?: boolean; image?: { data: string; mediaType: "image/webp" | "image/png" | "image/jpeg" } };
export type Usage = { input: number; output: number };
export type Event =
  | { type: "step"; text: string }
  | { type: "plan"; plan: Plan }
  | { type: "screen"; screen: Screen }
  | { type: "reply"; text: string }
  | { type: "usage"; usage: Usage }
  // Live board: the HTML of a screen as the AI writes it, in small pieces (only the first draft, not repairs).
  | { type: "chunk"; id: string; text: string }
  // Edits: which screens are being changed, and the new screen list when pages are added or removed.
  | { type: "working"; ids: string[] }
  | { type: "screens"; screens: { id: string; title: string }[] };

/** Called with each piece of a screen's HTML while the AI writes it. */
type OnText = (text: string) => void;

/** Sends the streamed text of one screen in batches (about 3 a second) so the board can show it live. */
function chunker(id: string, emit: (e: Event) => void): OnText {
  let buf = "";
  let last = 0;
  return (t) => {
    buf += t;
    const now = Date.now();
    if (now - last < 350) return;
    last = now;
    emit({ type: "chunk", id, text: buf });
    buf = "";
  };
}

export const DESIGNER = `You are the uniDev Mobile App Designer. You design original, usable mobile apps for iOS and Android.

Rules:
- Original: the design must look made for this client. A reference app, when given, is inspiration for quality and feel only: never reuse its palette, layout or content. A design the customer attached themself is different: follow its style as the brief says.
- Accessibility (WCAG 2.2 AA): text contrast at least 4.5:1 (3:1 for large text), touch targets at least 44px, visible labels, no information by colour alone.
- Safe areas: nothing important under the status bar or the home indicator.
- Honest content: real or plausible sample content specific to the subject. No lorem ipsum, no invented statistics, reviews, ratings counts or certifications.
- Platform conventions stay intact: tab bar for top-level sections, system back, native-looking controls.
- Write the app's text in the language the customer used.`;

export const SCREEN_RULES = `Output one complete HTML document for this one screen, and nothing else (no Markdown fences, no commentary).

The document is shown inside a phone frame, 390px wide and 844px tall, in a sandboxed iframe with scripts disabled.
- Start with <!doctype html>. Put all CSS in one <style> in <head>. No <script>, no inline event handlers, no external images.
- You may load the two plan fonts with one Google Fonts <link>. Draw images with CSS (gradients, shapes) or inline SVG.
- Define the plan tokens as CSS variables on :root (--bg, --surface, --ink, --muted, --primary, --on-primary, --accent, --line, --radius) and use them for every colour and radius.
- body: margin 0, width 390px, height 844px, overflow hidden, background var(--bg). Leave 54px at the top for the status bar and 34px at the bottom for the home indicator; draw a simple status bar (time, signal, battery) in the top area.
- Platform: the viewer sets data-os="ios" or data-os="android" on the <html> element; don't set it yourself. Write CSS for both with [data-os="android"] overrides that follow the plan's platform notes (for example: left-aligned headers, Material-style navigation bar, 48px targets). Default styles are iOS.
- If the screen belongs to a tab, draw the tab bar with all the plan tabs and mark this one as selected (aria-current).
- The screens become a clickable prototype: put data-goto="<screen id from the plan>" on every tappable element that opens another screen (tab bar items, the main buttons, list rows, cards), and data-goto="back" on back buttons. Use only ids from the plan.
- Show the screen in its main, filled state, with real or sample content. Make it beautiful, specific and polished: this is a design customers pay for.`;

export const AUDITOR = `You are the uniDev Visual Quality Auditor. You review one generated mobile screen (HTML) against its plan.
Fail the screen only for real problems a customer would notice:
- broken or missing structure (no content, content cut off, overlapping elements, text running out of the 390x844 frame),
- text contrast clearly below 4.5:1, touch targets clearly under 44px,
- placeholder text (lorem ipsum, "Text here"), invented statistics or reviews,
- the screen does not do what its plan purpose says, or ignores the plan tokens,
- missing tab bar when the screen belongs to a tab.
Do not fail for taste. List each issue as one short, fixable instruction.`;

function client(apiKey: string) {
  return new Anthropic({ apiKey, maxRetries: 2 });
}

function addUsage(total: Usage, u: { input_tokens: number; output_tokens: number }) {
  total.input += u.input_tokens;
  total.output += u.output_tokens;
}

/** Deterministic checks and clean-up, run on every screen before the model audit. */
export function cleanHtml(raw: string) {
  let html = raw.trim().replace(/^```(?:html)?\s*/i, "").replace(/```\s*$/, "");
  const start = html.search(/<!doctype html/i);
  if (start > 0) html = html.slice(start);
  const end = html.toLowerCase().lastIndexOf("</html>");
  if (end > 0) html = html.slice(0, end + 7);
  // Defence in depth: the viewer's sandbox already blocks scripts.
  // The viewer sets data-os on <html>; one written by the AI would override it, so it is removed here.
  html = html.replace(/<html\b[^>]*>/i, (tag) => tag.replace(/\sdata-os\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, ""));
  html = html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, "");
  const problems: string[] = [];
  if (!/<!doctype html/i.test(html) || !/<\/html>/i.test(html)) problems.push("The document is incomplete: it must start with <!doctype html> and end with </html>.");
  if (/lorem ipsum/i.test(html)) problems.push("Replace the lorem ipsum with real or sample content.");
  if (!/var\(--primary\)/.test(html) || !/var\(--ink\)/.test(html)) problems.push("Use the plan tokens as CSS variables (var(--primary), var(--ink) and the others) for every colour.");
  if (html.length > 200_000) problems.push("The document is too large; simplify it.");
  return { html, problems };
}

function textOf(msg: Anthropic.Beta.BetaMessage) {
  return msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
}

function refusalMessage(stop: string | null) {
  return stop === "refusal" ? "The model declined this request. Try describing the app differently." : null;
}

async function makePlan(ai: Anthropic, model: string, idea: string, ref: Reference | null, usage: Usage, dir?: Direction | null) {
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (ref?.image) content.push({ type: "image", source: { type: "base64", media_type: ref.image.mediaType, data: ref.image.data } });
  content.push({
    type: "text",
    text: [
      `The customer's idea:\n${idea}`,
      ref?.own ? "The customer attached a design they like (attached image: " + ref.kind + "). Follow its visual style where it fits the idea: mood, palette family, typography feel, density and shapes. Build the customer's own app: never copy its text, logos, photos or brand name." : ref ? `Reference app picked by the customer: ${ref.name} (${ref.kind}). ${ref.image ? "Its home screen is attached. " : ""}Take inspiration from its quality and polish only; make the new app clearly different in palette and layout.` : "No reference app.",
      ...(dir ? [directionPrompt(dir)] : []),
      "Plan the app: brief summary and assumptions, a direction (consider 2 or 3 in your head, give the chosen one and why), tokens, one signature element, 3 to 5 tabs, exactly 6 screens (a first-launch or welcome screen, the home screen with the main job, a list or browse screen, a detail screen, a form, booking or checkout screen, and a profile or settings screen, adapted to this app), and platform notes.",
    ].join("\n\n"),
  });
  const res = await ai.beta.messages.parse({
    model,
    max_tokens: 16000,
    betas: BETAS,
    fallbacks: "default",
    output_config: { effort: "high", format: betaZodOutputFormat(PlanSchema) },
    system: DESIGNER,
    messages: [{ role: "user", content }],
  });
  addUsage(usage, res.usage);
  const refused = refusalMessage(res.stop_reason);
  if (refused) throw new StudioError(refused);
  if (!res.parsed_output) throw new StudioError("The plan came back incomplete. Try again.");
  const plan = res.parsed_output;
  plan.screens = plan.screens.slice(0, 6);
  return plan;
}

async function writeScreen(ai: Anthropic, model: string, plan: Plan, i: number, fix: { html: string; issues: string[] } | null, usage: Usage, onText?: OnText, kit?: Kit | null) {
  const s = plan.screens[i]!;
  const lib = kit ? kitPrompt(kit, s.id) : "";
  const ask = fix
    ? `Here is your previous HTML for the screen "${s.title}":\n\n${fix.html}\n\nFix these issues and return the complete corrected document:\n- ${fix.issues.join("\n- ")}`
    : `Design the screen "${s.title}" (${s.id}).`;
  const stream = ai.beta.messages.stream({
    model,
    max_tokens: 32000,
    betas: BETAS,
    fallbacks: "default",
    output_config: { effort: "medium" },
    system: `${DESIGNER}\n\n${SCREEN_RULES}`,
    messages: [{ role: "user", content: `The app plan:\n${JSON.stringify(plan)}\n\n${lib ? lib + "\n\n" : ""}${ask}` }],
  });
  if (onText) stream.on("text", onText);
  const msg = await stream.finalMessage();
  addUsage(usage, msg.usage);
  const refused = refusalMessage(msg.stop_reason);
  if (refused) throw new StudioError(refused);
  if (msg.stop_reason === "max_tokens") return { html: "", problems: ["The screen was too long and got cut off. Make it simpler and shorter."] };
  return cleanHtml(textOf(msg));
}

async function audit(ai: Anthropic, model: string, plan: Plan, i: number, html: string, usage: Usage) {
  const s = plan.screens[i]!;
  const res = await ai.beta.messages.parse({
    model,
    max_tokens: 4000,
    betas: BETAS,
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(AuditSchema) },
    system: AUDITOR,
    messages: [{ role: "user", content: `Plan tokens and tabs: ${JSON.stringify({ tokens: plan.tokens, tabs: plan.tabs })}\nScreen plan: ${JSON.stringify(s)}\n\nHTML:\n${html}` }],
  });
  addUsage(usage, res.usage);
  return res.parsed_output ?? { pass: true, issues: [] };
}

/** One screen through the gate: write, check, audit, repair at most twice. */
async function screenThroughGate(ai: Anthropic, model: string, plan: Plan, i: number, usage: Usage, onText?: OnText, kit?: Kit | null): Promise<Screen> {
  const s = plan.screens[i]!;
  let out = await writeScreen(ai, model, plan, i, null, usage, onText, kit);
  let issues: string[] = [];
  for (let repairs = 0; ; repairs++) {
    issues = out.problems.length ? out.problems : (await audit(ai, model, plan, i, out.html, usage)).issues;
    const pass = out.problems.length === 0 && issues.length === 0;
    if (pass || repairs === 2) {
      if (!out.html) throw new StudioError(`The screen "${s.title}" could not be made. Try again.`);
      return { id: s.id, title: s.title, html: out.html, repairs, issues: pass ? [] : issues };
    }
    out = await writeScreen(ai, model, plan, i, { html: out.html, issues }, usage, undefined, kit);
  }
}

export class StudioError extends Error {}

/** Turns an API error into a message for the customer (never includes the key). */
export function explain(err: unknown) {
  if (err instanceof StudioError) return err.message;
  if (err instanceof Anthropic.AuthenticationError) return "Your Anthropic key was not accepted. Check it in the Claude Console and try again.";
  if (err instanceof Anthropic.PermissionDeniedError) return "Your Anthropic key does not have access to this model.";
  if (err instanceof Anthropic.RateLimitError) return "Your Anthropic account hit its rate limit. Wait a minute and try again.";
  if (err instanceof Anthropic.BadRequestError && /credit|balance|billing/i.test(err.message)) return "Your Anthropic account has no credit left. Add credit in the Claude Console.";
  if (err instanceof Anthropic.APIConnectionError) return "Could not reach Anthropic. Try again in a moment.";
  if (err instanceof Anthropic.APIError) return `Anthropic returned an error (${err.status ?? "unknown"}). Try again.`;
  return "Something went wrong while designing your app. Try again.";
}

/**
 * How the pipeline reaches the uniDev library (passed in by the API route, so this file stays free of server code).
 * kit() returns candidate components (several per need) and icons for a plan or a change request.
 */
export type LibraryHooks = {
  /** The seeded design direction for a new app, before its plan (variety between apps). */
  direction?: (idea: string) => Promise<Direction | null>;
  kit: (plan: Plan, request?: string, dir?: Direction | null, saved?: { seed?: number; design?: LibraryInfo["design"] }) => Promise<Kit | null>;
};

const ChoiceSchema = z.object({
  choices: z.array(z.object({ need: z.string(), slug: z.string().describe("The slug of the chosen candidate") })),
  notes: z.string().describe("Two or three sentences: how to adapt these components so they read as one family in this app (shared radius, shadow, motion, weight)"),
});

/** Picks, for each need, the candidate that best fits the app's direction, and writes how to unify them. */
async function chooseKit(ai: Anthropic, model: string, plan: Plan, kit: Kit, usage: Usage): Promise<Kit> {
  const needs = kit.components.map((c) => [c, ...(kit.alternatives[c.need] ?? [])]);
  if (!needs.some((list) => list.length > 1)) return kit;
  const brief = needs.map((list) => `Need: ${list[0]!.need}\n${list.map((c) => `- ${c.slug}: ${c.title}. CSS starts: ${c.css.replace(/\s+/g, " ").slice(0, 380)}`).join("\n")}`).join("\n\n");
  try {
    const res = await ai.beta.messages.parse({
      model,
      max_tokens: 3000,
      betas: BETAS,
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(ChoiceSchema) },
      system: `${DESIGNER}\n\nYou pick open-source components for the app below. For each need choose the candidate that fits its direction and tokens best and can be restyled cleanly; prefer clear, calm, accessible components over flashy ones.`,
      messages: [{ role: "user", content: `App: ${plan.appName}. ${plan.summary}\nDirection: ${plan.direction.name}: ${plan.direction.why}\nSignature: ${plan.signature}\nTokens: ${JSON.stringify(plan.tokens)}\n\n${brief}` }],
    });
    addUsage(usage, res.usage);
    const out = res.parsed_output;
    if (!out) return kit;
    const components = needs.map((list) => list.find((c) => out.choices.some((ch) => ch.slug === c.slug)) ?? list[0]!);
    const alternatives = Object.fromEntries(needs.map((list) => [list[0]!.need, list.filter((c) => !components.includes(c))]));
    return { ...kit, components, alternatives, notes: out.notes };
  } catch {
    return kit; // choosing is an improvement, never a reason to fail the run
  }
}

/** Runs the pipeline, reporting progress through `emit`. Returns the plan and the screens in plan order. */
export async function generateApp(opts: { apiKey: string; idea: string; reference: Reference | null; model?: string; emit: (e: Event) => void; library?: LibraryHooks }) {
  const ai = client(opts.apiKey);
  const model = opts.model ?? DEFAULT_MODEL;
  const usage: Usage = { input: 0, output: 0 };
  const dir = opts.library?.direction ? await opts.library.direction(opts.idea).catch(() => null) : null;
  opts.emit({ type: "step", text: dir ? `Writing the brief and planning your screens (${dir.archetype.name.toLowerCase()} layout, ${dir.display.family} and ${dir.text.family})` : "Writing the brief and planning your screens" });
  const plan = await makePlan(ai, model, opts.idea, opts.reference, usage, dir);
  opts.emit({ type: "plan", plan });
  let kit: Kit | null = null;
  if (opts.library) {
    opts.emit({ type: "step", text: "Picking components and icons from the uniDev library" });
    kit = await opts.library.kit(plan, undefined, dir).catch(() => null);
    if (kit) kit = await chooseKit(ai, model, plan, kit, usage);
    if (kit?.components.length) opts.emit({ type: "step", text: `Using ${kit.components.map((c) => c.title).join(", ")}${kit.iconSet ? ` and ${kit.iconSet.name} icons` : ""}` });
  }
    opts.emit({ type: "step", text: `Designing ${plan.screens.length} screens` });
  const screens = await Promise.all(
    plan.screens.map(async (_, i) => {
      const screen = await screenThroughGate(ai, model, plan, i, usage, chunker(plan.screens[i]!.id, opts.emit), kit);
      opts.emit({ type: "screen", screen });
      return screen;
    }),
  );
  opts.emit({ type: "usage", usage });
  const library = creditsFor(kit, screens.map((s) => s.html));
  return { plan, screens, usage, model, library, kit };
}

// ---------------------------------------------------------------------------------------------------------------
// Edits (generation-plan.md, step D): a chat instruction changes the saved app. One small call decides which screens
// the instruction touches (and new tokens when it changes the whole look), then those screens are rewritten in
// parallel and checked. The API route saves the result as a new version, so every edit can be undone.

export type Doc = { plan: Plan; screens: { id: string; title: string; html: string }[]; library?: LibraryInfo | null; /** LOOP designs: what code export needs (lib/studio/expo). */ app?: LoopApp | null };

/** What the customer selected on the board: a screen, and optionally one element in it. */
export type Target = { screenId: string; element?: { path: string; label: string; tag: string; html: string } };

export const MAX_SCREENS = 12;

const NewScreen = PlanSchema.shape.screens.element.extend({
  after: z.string().nullable().describe("The id of the screen it comes after, or null for the end"),
});

const EditSchema = z.object({
  reply: z.string().describe("One or two short sentences to the customer: what you will change. In their language."),
  changes: z.array(z.object({ id: z.string().describe("A screen id from the list"), change: z.string().describe("Precise instruction for this screen") })),
  tokens: PlanSchema.shape.tokens.nullable().describe("The full new token set when the instruction changes colours, fonts or radius for the whole app, otherwise null"),
  add: z.array(NewScreen).describe("New screens the customer asks for, otherwise empty"),
  remove: z.array(z.string()).describe("Ids of screens the customer asks to delete, otherwise empty"),
});

function describeTarget(doc: Doc, t: Target | undefined) {
  if (!t) return "";
  const screen = doc.screens.find((s) => s.id === t.screenId);
  if (!screen) return "";
  if (!t.element) return `The customer has selected the screen "${screen.title}" (${screen.id}) on the board. Their request is about this screen unless they clearly say otherwise.`;
  return `The customer has selected one element on the screen "${screen.title}" (${screen.id}): a <${t.element.tag}> "${t.element.label}", at CSS path ${t.element.path}. Its HTML starts:\n${t.element.html}\nTheir request is about this element unless they clearly say otherwise.`;
}

async function reviseScreen(ai: Anthropic, model: string, plan: Plan, screen: Doc["screens"][number], change: string, usage: Usage, onText?: OnText, kit?: Kit | null) {
  let html = screen.html;
  const lib = kit ? kitPrompt(kit, screen.id) : "";
  let ask = `Apply this change to the screen "${screen.title}": ${change}\nKeep everything else as it is.`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const stream = ai.beta.messages.stream({
      model,
      max_tokens: 32000,
      betas: BETAS,
      fallbacks: "default",
      output_config: { effort: "medium" },
      system: `${DESIGNER}\n\n${SCREEN_RULES}`,
      messages: [{ role: "user", content: `The app plan:\n${JSON.stringify(plan)}\n\n${lib ? lib + "\nKeep the components and credit comments already in the screen unless the change replaces them.\n\n" : ""}The current HTML of the screen "${screen.title}":\n\n${html}\n\n${ask}\nReturn the complete updated document.` }],
    });
    if (onText && attempt === 0) stream.on("text", onText);
    const msg = await stream.finalMessage();
    addUsage(usage, msg.usage);
    const refused = refusalMessage(msg.stop_reason);
    if (refused) throw new StudioError(refused);
    const out = msg.stop_reason === "max_tokens" ? { html: "", problems: ["The screen got cut off. Make it shorter."] } : cleanHtml(textOf(msg));
    if (!out.problems.length) return out.html;
    if (out.html) html = out.html;
    ask = `Fix these issues and keep the requested change (${change}):\n- ${out.problems.join("\n- ")}`;
  }
  throw new StudioError(`The screen "${screen.title}" could not be changed. Try rephrasing your request.`);
}

function kebab(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "screen";
}

/**
 * Applies one chat instruction to a saved app: changes screens, adds or removes pages, or changes the whole look.
 * When the customer selected a screen or an element on the board, the request is aimed at it. Screens are written
 * live (chunk events). Returns the new document and the reply for the chat.
 */
export async function editApp(opts: { apiKey: string; doc: Doc; instruction: string; target?: Target; model?: string; emit: (e: Event) => void; library?: LibraryHooks }) {
  const ai = client(opts.apiKey);
  const model = opts.model ?? DEFAULT_MODEL;
  const usage: Usage = { input: 0, output: 0 };
  const { doc } = opts;
  const target = describeTarget(doc, opts.target);
  opts.emit({ type: "step", text: "Reading your request" });
  const res = await ai.beta.messages.parse({
    model,
    max_tokens: 8000,
    betas: BETAS,
    fallbacks: "default",
    output_config: { effort: target ? "low" : "medium", format: betaZodOutputFormat(EditSchema) },
    system: `${DESIGNER}\n\nThe customer is editing an app you designed. Decide what their request changes:
- changes: the existing screens that really change, with a precise instruction for each.
- tokens: the full new token set only when the request changes the whole look (colours, fonts, corner radius); then list every screen in changes.
- add: new screens they ask for (a full plan for each: id in kebab-case, title, tab from the plan's tabs or 'none', purpose, content, actions, and the screen it comes after). The app can have at most ${MAX_SCREENS} screens.
- remove: screens they ask to delete. Keep at least one screen.
If the request is unclear or impossible, change nothing and say so in the reply.`,
    messages: [{ role: "user", content: `The app plan:\n${JSON.stringify(doc.plan)}\n\nScreens: ${doc.screens.map((s) => `${s.id} (${s.title})`).join(", ")}\n\n${target ? target + "\n\n" : ""}The customer's request:\n${opts.instruction}` }],
  });
  addUsage(usage, res.usage);
  const refused = refusalMessage(res.stop_reason);
  if (refused) throw new StudioError(refused);
  const edit = res.parsed_output;
  if (!edit) throw new StudioError("I could not understand that change. Try saying it differently.");

  // The new plan: tokens, removed screens, added screens (unique ids, inserted after the screen named).
  let planScreens = doc.plan.screens.filter((s) => !edit.remove.includes(s.id));
  if (!planScreens.length) planScreens = doc.plan.screens.slice(0, 1);
  const removed = doc.plan.screens.filter((s) => !planScreens.includes(s)).map((s) => s.id);
  const added: string[] = [];
  for (const a of edit.add) {
    if (planScreens.length >= MAX_SCREENS) break;
    let id = kebab(a.id || a.title);
    for (let n = 2; planScreens.some((s) => s.id === id); n++) id = `${kebab(a.id || a.title)}-${n}`;
    const { after, ...screen } = a;
    const at = after ? planScreens.findIndex((s) => s.id === after) : -1;
    planScreens.splice(at >= 0 ? at + 1 : planScreens.length, 0, { ...screen, id });
    added.push(id);
  }
  const plan: Plan = { ...doc.plan, tokens: edit.tokens ?? doc.plan.tokens, screens: planScreens };
  const changes = edit.changes.filter((c) => planScreens.some((s) => s.id === c.id) && !added.includes(c.id));
  opts.emit({ type: "reply", text: edit.reply });
  if (!changes.length && !added.length && !removed.length) {
    opts.emit({ type: "usage", usage });
    return { doc, reply: edit.reply, changed: [] as string[], usage, model };
  }
  if (added.length || removed.length) opts.emit({ type: "screens", screens: plan.screens.map((s) => ({ id: s.id, title: s.title })) });
  const working = [...changes.map((c) => c.id), ...added];
  if (working.length) {
    opts.emit({ type: "working", ids: working });
    opts.emit({ type: "step", text: [changes.length ? `Updating ${changes.length} screen${changes.length === 1 ? "" : "s"}` : "", added.length ? `designing ${added.length} new screen${added.length === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ").replace(/^d/, "D") });
  }

  // Library parts for this change: the new parts the request asks for (and icons), never the ones the app already has.
  let kit: Kit | null = null;
  if (opts.library && working.length) {
    kit = await opts.library.kit({ ...plan, screens: plan.screens.filter((s) => working.includes(s.id)) }, `${opts.instruction}\n${changes.map((c) => c.change).join("\n")}`, null, { seed: doc.library?.seed, design: doc.library?.design }).catch(() => null);
    if (kit) kit = await chooseKit(ai, model, plan, kit, usage);
  }
  const html = new Map<string, string>();
  await Promise.all([
    ...changes.map(async (c) => {
      const screen = doc.screens.find((s) => s.id === c.id)!;
      let change = edit.tokens ? `${c.change} Use the new tokens: ${JSON.stringify(edit.tokens)}.` : c.change;
      if (opts.target?.element && c.id === opts.target.screenId) change += `\nThe customer selected this element: a <${opts.target.element.tag}> "${opts.target.element.label}" at CSS path ${opts.target.element.path}, starting:\n${opts.target.element.html}`;
      const out = await reviseScreen(ai, model, plan, screen, change, usage, chunker(c.id, opts.emit), kit);
      html.set(c.id, out);
      opts.emit({ type: "screen", screen: { id: screen.id, title: screen.title, html: out, repairs: 0, issues: [] } });
    }),
    ...added.map(async (id) => {
      const i = plan.screens.findIndex((s) => s.id === id);
      const screen = await screenThroughGate(ai, model, plan, i, usage, chunker(id, opts.emit), kit);
      html.set(id, screen.html);
      opts.emit({ type: "screen", screen });
    }),
  ]);
  opts.emit({ type: "usage", usage });
  const screensNext = plan.screens.map((s) => ({ id: s.id, title: s.title, html: html.get(s.id) ?? doc.screens.find((d) => d.id === s.id)?.html ?? "" }));
  // Credits: what the app kept from before (still marked in its screens) plus what this change added.
  const all = screensNext.map((s) => s.html);
  const kept = (doc.library?.credits ?? []).filter((c) => all.some((h) => h.includes(`uniDev library: ${c.slug} |`)));
  const lib = creditsFor(kit, all, kept);
  const next: Doc = { plan, screens: screensNext, library: lib ? { ...lib, seed: doc.library?.seed || lib.seed, icons: lib.icons ?? doc.library?.icons ?? null, fonts: lib.fonts?.length ? lib.fonts : doc.library?.fonts, design: doc.library?.design ?? lib.design } : doc.library ?? null, ...(doc.app ? { app: doc.app } : {}) };
  return { doc: next, reply: edit.reply, changed: [...html.keys(), ...removed], usage, model };
}
