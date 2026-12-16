/**
 * LOOP engine, text step. One short call to a small open model writes the app's words (name, screen titles, items,
 * prices…) in the customer's language. Providers speak the OpenAI-compatible chat API and are tried in order, up to
 * four slots, each set by three env vars (URL, KEY, MODEL):
 *   1. LOOP_TEXT_*    main      (owner's plan 2026-12-16: Cerebras, gpt-oss-120b, paid)
 *   2. LOOP_TEXT2_*   backup    (OpenRouter, qwen/qwen4-35b-a3b, paid, routes between several hosts)
 *   3. LOOP_TEXT3_*   parachute (NVIDIA free tier, qwen/qwen4-35b-a3b)
 *   4. LOOP_TEXT4_*   parachute (Groq free tier, openai/gpt-oss-20b)
 *   then LOOP's own sample words, so a generation never fails because of the text step.
 * A slot is only called when the ones before it fail (limit, error, bad answer or too slow). Answers are cached per
 * idea for a day on each server instance, so the same idea twice costs one call.
 */
import { createHash } from "node:crypto";
import { validContent, type Content } from "./content";

/** source: the host that answered (cerebras, openrouter, nvidia, groq…), or "cache" / "sample". */
export type TextResult = { content: Content; source: string; ms: number; usage: { input: number; output: number }; note?: string };

type Provider = { name: string; url: string; key: string; model: string; timeout: number };

const SLOTS = ["", "2", "3", "4"];
const TIMEOUTS = [6000, 9000, 7000, 5000];

/** A short name for logs and notes, from the host: api.cerebras.ai → cerebras. */
function hostName(url: string, slot: number): string {
  try {
    const parts = new URL(url).hostname.split(".");
    return parts.length >= 2 ? parts[parts.length - 2]! : `slot${slot + 1}`;
  } catch {
    return `slot${slot + 1}`;
  }
}

function providers(): Provider[] {
  const env = process.env;
  const list: Provider[] = [];
  SLOTS.forEach((n, i) => {
    const url = env[`LOOP_TEXT${n}_URL`], key = env[`LOOP_TEXT${n}_KEY`], model = env[`LOOP_TEXT${n}_MODEL`];
    if (url && key && model) list.push({ name: hostName(url, i), url, key, model, timeout: TIMEOUTS[i]! });
  });
  return list;
}

export function textConfigured() {
  return providers().length > 0;
}

const SYSTEM =
  "You write the words for a mobile app design. Reply with one JSON object only, with exactly the same keys and shapes as the example, rewritten for the customer's idea. Write every string in the language the customer's idea is written in (an idea written in English gets English, even when it names a place where another language is spoken; Darija written in Latin letters gets Darija in Latin letters). Use realistic, specific sample content: real-sounding names, prices in a fitting currency, short labels. Keep every string as short as in the example. No lorem ipsum, no invented ratings or reviews.";

const CACHE_MS = 24 * 3600 * 1000;
const CACHE_MAX = 500;
const cache = new Map<string, { at: number; content: Content }>();

function cacheKey(idea: string, sample: Content) {
  return createHash("sha256").update(`${idea.trim().toLowerCase()}|${sample.screens.join(",")}`).digest("hex");
}

/**
 * Speed settings per host, measured 2026-12-16 on the same prompt: the models think before answering unless told
 * not to. NVIDIA: thinking off AND JSON mode (JSON mode alone made it think to the token
 * limit; thinking off alone sometimes broke the JSON), about 4.5 s but sometimes much slower on the shared free tier. Groq (gpt-oss-20b): low reasoning with JSON mode, about 1.1 s.
 */
function tuning(url: string): Record<string, unknown> {
  if (url.includes("nvidia.com")) return { chat_template_kwargs: { enable_thinking: false, thinking: false }, response_format: { type: "json_object" } };
  if (url.includes("groq.com") || url.includes("cerebras.ai")) return { reasoning_effort: "low", response_format: { type: "json_object" } };
  // OpenRouter: no thinking, fastest host first, only hosts that support JSON mode, and it moves to another host on errors.
  if (url.includes("openrouter.ai")) return { reasoning: { enabled: false }, response_format: { type: "json_object" }, provider: { sort: "throughput", allow_fallbacks: true, require_parameters: true } };
  return { response_format: { type: "json_object" } };
}

/** A plain guess of the idea's language for the common cases; the model decides for the rest (Darija, Arabic…). */
export function languageOf(idea: string): string | null {
  const t = ` ${idea.toLowerCase()} `;
  const n = (re: RegExp) => (t.match(re) ?? []).length;
  const scores: [string, number][] = [
    ["English", n(/\b(the|a|an|in|on|for|with|my|i|and|to|of|that|where|people|want|need|sell|app|reminder|search|booking|delivery)\b/g) - n(/\b(app)\b/g) * (/[éèàçñäöü]/.test(idea) ? 1 : 0)],
    ["French", n(/\b(une|un|pour|avec|des|les|je|qui|dans|vendre|réserver)\b/g) + n(/[éèêàçù]/g)],
    ["Spanish", n(/\b(una|para|con|los|las|del|quiero|pedir|y)\b/g) + n(/[ñ¿¡]/g) * 2],
    ["German", n(/\b(eine|ein|für|mit|und|die|der|das|ich)\b/g) + n(/[äöüß]/g)],
    ["Portuguese", n(/\b(uma|para|com|os|as|do|da|quero)\b/g) + n(/[ãõ]/g) * 2],
  ];
  if (/[\u0600-\u06ff]/.test(idea) || /\b(bghit|dial|dyal|f|bach|lli|mzyan|chi)\b/i.test(idea)) return null;
  scores.sort((x, y) => y[1] - x[1]);
  const [best, second] = scores;
  return best![1] >= 1 && best![1] > second![1] ? best![0] : null;
}

type Attempt = { ok: true; content: Content; usage: { input: number; output: number }; note?: string } | { ok: false; note: string; usage: { input: number; output: number } };

async function ask(p: Provider, idea: string, sample: Content, fetcher: typeof fetch): Promise<Attempt> {
  const none = { input: 0, output: 0 };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), p.timeout);
  try {
    const res = await fetcher(`${p.url.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${p.key}` },
      body: JSON.stringify({
        model: p.model,
        temperature: 0.7,
        max_tokens: 1800,
        ...tuning(p.url),
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: `Customer's idea:\n${idea}\n\n${languageOf(idea) ? `Write every string in ${languageOf(idea)}.\n\n` : ""}Example JSON:\n${JSON.stringify(sample)}` },
        ],
      }),
    });
    if (!res.ok) return { ok: false, note: `${p.name} answered ${res.status}`, usage: none };
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } };
    const usage = { input: data.usage?.prompt_tokens ?? 0, output: data.usage?.completion_tokens ?? 0 };
    const raw = data.choices?.[0]?.message?.content ?? "";
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, ""));
    } catch {
      parsed = null;
    }
    let failed: string[] = [];
    const content = validContent(parsed, sample, (parts) => (failed = parts));
    if (content === sample) return { ok: false, note: `${p.name} answer did not fit (${failed.join(", ")})`, usage };
    return { ok: true, content, usage, note: failed.length ? `${p.name}: sample words used for ${failed.join(", ")}` : undefined };
  } catch (err) {
    return { ok: false, note: err instanceof Error && err.name === "AbortError" ? `${p.name} too slow` : `${p.name} unreachable`, usage: none };
  } finally {
    clearTimeout(timer);
  }
}

/** `fetcher` is only replaced in tests. */
export async function writeText(idea: string, sample: Content, fetcher: typeof fetch = fetch): Promise<TextResult> {
  const t0 = Date.now();
  const key = cacheKey(idea, sample);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return { content: structuredClone(hit.content), source: "cache", ms: Date.now() - t0, usage: { input: 0, output: 0 } };

  const list = providers();
  if (!list.length) return { content: sample, source: "sample", ms: 0, usage: { input: 0, output: 0 }, note: "no text model set" };
  const usage = { input: 0, output: 0 };
  const notes: string[] = [];
  for (const p of list) {
    const r = await ask(p, idea, sample, fetcher);
    usage.input += r.usage.input;
    usage.output += r.usage.output;
    if (r.ok) {
      if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
      cache.set(key, { at: Date.now(), content: structuredClone(r.content) });
      if (r.note) notes.push(r.note);
      return { content: r.content, source: p.name, ms: Date.now() - t0, usage, note: notes.length ? notes.join("; ") : undefined };
    }
    notes.push(r.note);
  }
  return { content: sample, source: "sample", ms: Date.now() - t0, usage, note: notes.join("; ") };
}

/**
 * Any JSON task on the same providers, in the same order (used by LOOP v2's screen planner). `read` turns the parsed
 * answer into a value or null (then the next provider is tried). `timeoutMs` replaces the short per-slot timeouts.
 */
export async function askModels<T>(opts: { system: string; user: string; maxTokens: number; timeoutMs: number; read: (parsed: unknown) => { value: T; note?: string } | { error: string }; fetcher?: typeof fetch }): Promise<{ value: T | null; source: string; ms: number; usage: { input: number; output: number }; notes: string[] }> {
  const t0 = Date.now();
  const fetcher = opts.fetcher ?? fetch;
  const usage = { input: 0, output: 0 };
  const notes: string[] = [];
  for (const p of providers()) {
    const left = opts.timeoutMs - (Date.now() - t0);
    if (left < 3000) { notes.push("out of time"); break; }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), left);
    try {
      const res = await fetcher(`${p.url.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        signal: ctrl.signal,
        headers: { "content-type": "application/json", authorization: `Bearer ${p.key}` },
        body: JSON.stringify({ model: p.model, temperature: 0.85, max_tokens: opts.maxTokens, ...tuning(p.url), messages: [{ role: "system", content: opts.system }, { role: "user", content: opts.user }] }),
      });
      if (!res.ok) { notes.push(`${p.name} answered ${res.status}`); continue; }
      const data = (await res.json()) as { choices?: { message?: { content?: string }; finish_reason?: string }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } };
      usage.input += data.usage?.prompt_tokens ?? 0;
      usage.output += data.usage?.completion_tokens ?? 0;
      const raw = data.choices?.[0]?.message?.content ?? "";
      let parsed: unknown = null;
      try { parsed = JSON.parse(raw.replace(/^[\s\S]*?(?=\{)/, "").replace(/```\s*$/, "")); } catch { parsed = null; }
      const r = opts.read(parsed);
      if ("error" in r) { notes.push(`${p.name}: ${r.error}${data.choices?.[0]?.finish_reason === "length" ? " (cut off)" : ""}`); continue; }
      if (r.note) notes.push(`${p.name}: ${r.note}`);
      return { value: r.value, source: p.name, ms: Date.now() - t0, usage, notes };
    } catch (err) {
      notes.push(err instanceof Error && err.name === "AbortError" ? `${p.name} too slow` : `${p.name} unreachable`);
    } finally {
      clearTimeout(timer);
    }
  }
  return { value: null, source: "none", ms: Date.now() - t0, usage, notes };
}
