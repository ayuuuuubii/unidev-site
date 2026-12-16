import { currentUser } from "@/lib/supabase/server";
import { createProject, freeLeft } from "@/lib/studio/store";
import { DEFAULT_MODEL, explain, generateApp, type Event, type Reference } from "@/lib/studio/pipeline";
import { refById } from "@/components/studio-app/launch";
import { STUDIO_MODELS } from "@/lib/studio/limits";
import { libraryHooks } from "@/lib/library/assist";
import { generateWithLoop } from "@/lib/studio/loop";

export const maxDuration = 300;

const MODELS = new Set<string>(STUDIO_MODELS.map((m) => m.id));

function json(status: number, body: object) {
  return Response.json(body, { status });
}

/**
 * POST /api/studio/generate: designs a new app from an idea.
 * - With the customer's own Anthropic key (x-anthropic-key header, used for this run only, never stored or logged):
 *   the Claude pipeline.
 * - Without a key: uniDev's LOOP engine (owner decision 2026-12-16: the free generations need no key). LOOP draws the
 *   screens itself and pays one short text call on uniDev's providers (lib/studio/loop/text.ts).
 * Both count against the free generations.
 * The response is NDJSON: one Event per line, then {type:"done", projectId} or {type:"error", message}.
 */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return json(401, { error: "Sign in to generate an app." });

  const apiKey = req.headers.get("x-anthropic-key")?.trim() ?? "";
  if (apiKey && !/^sk-ant-[\w-]{20,}$/.test(apiKey)) return json(400, { error: "That doesn't look like an Anthropic API key. Check it, or leave it empty to use LOOP." });
  const useLoop = !apiKey;

  const body = (await req.json().catch(() => null)) as { idea?: unknown; reference?: unknown; model?: unknown; attachment?: unknown } | null;
  const idea = typeof body?.idea === "string" ? body.idea.trim() : "";
  if (idea.length < 3 || idea.length > 4000) return json(400, { error: "Describe your app in 3 to 4000 characters." });
  const refApp = typeof body?.reference === "string" ? refById(body.reference) : null;
  const model = typeof body?.model === "string" && MODELS.has(body.model) ? body.model : DEFAULT_MODEL;

  const left = await freeLeft(user.id);
  if (left === null) return json(500, { error: "Could not check your free generations. Try again." });
  if (left <= 0) return json(402, { error: "You have used your free generations. Plans are coming soon; editing stays free." });

  // The customer's own reference: a JPEG made in their browser (max 1280px), checked here before it reaches the AI.
  const att = body?.attachment as { data?: unknown; mediaType?: unknown; kind?: unknown } | null | undefined;
  let own: Reference | null = null;
  if (att) {
    const data = typeof att.data === "string" ? att.data : "";
    const okType = att.mediaType === "image/jpeg";
    if (!okType || data.length < 100 || data.length > 2_800_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data) || !data.startsWith("/9j/")) {
      return json(400, { error: "That reference image could not be used. Try another one." });
    }
    own = { name: "the customer's own design", kind: att.kind === "video" ? "a frame from a video they shared" : "an image they shared", own: true, image: { data, mediaType: "image/jpeg" } };
  }

  let reference: Reference | null = own;
  if (!own && refApp && !useLoop) {
    reference = { name: refApp.name, kind: refApp.kind };
    const img = await fetch(new URL(`/previews/${refApp.slug}/cover.webp`, req.url)).catch(() => null);
    if (img?.ok) reference.image = { data: Buffer.from(await img.arrayBuffer()).toString("base64"), mediaType: "image/webp" };
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      const send = (e: Event | { type: "done"; projectId: string } | { type: "error"; message: string }) => {
        ctrl.enqueue(enc.encode(JSON.stringify(e) + "\n"));
      };
      try {
        if (useLoop) {
          // LOOP's token usage is uniDev's cost, not the customer's, so it is not shown to them as their bill.
          const out = await generateWithLoop({ idea, refId: refApp?.id ?? null, seed: user.id, userId: user.id, emit: (e) => { if (e.type !== "usage") send(e); } });
          send({ type: "step", text: "Saving your project" });
          const doc = { plan: out.plan, screens: out.screens.map(({ id, title, html }) => ({ id, title, html })), library: null };
          const saved = await createProject({ userId: user.id, idea, referenceApp: refApp?.id ?? null, doc, provider: "loop", model: out.model, tokens: null });
          if ("error" in saved) {
            send({ type: "error", message: saved.error === "limit" ? "You have used your 2 free generations. Plans are coming soon; editing stays free." : "Your app was designed but could not be saved. Try again." });
            return;
          }
          console.info("[studio/loop]", JSON.stringify({ text: out.text.source, note: out.text.note ?? null, ms: out.timing.totalMs, tokens: out.usage }));
          send({ type: "done", projectId: saved.id });
          return;
        }
        const out = await generateApp({ apiKey, idea, reference, model, emit: send, library: libraryHooks(user.id) });
        send({ type: "step", text: "Saving your project" });
        const doc = { plan: out.plan, screens: out.screens.map(({ id, title, html }) => ({ id, title, html })), library: out.library };
        const saved = await createProject({ userId: user.id, idea, referenceApp: refApp?.id ?? null, doc, provider: "anthropic", model: out.model, tokens: { ...out.usage, source: "measured" } });
        if ("error" in saved) {
          send({ type: "error", message: saved.error === "limit" ? "You have used your 2 free generations. Plans are coming soon; editing stays free." : "Your app was designed but could not be saved. Try again." });
          return;
        }
        send({ type: "done", projectId: saved.id });
      } catch (err) {
        const saving = err instanceof Error && err.message.startsWith("save ");
        send({ type: "error", message: saving ? "Your app was designed but could not be saved. Try again." : explain(err) });
      } finally {
        ctrl.close();
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
