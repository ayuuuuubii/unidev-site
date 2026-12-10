import { currentUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { DEFAULT_MODEL, explain, generateApp, type Event, type Reference } from "@/lib/studio/pipeline";
import { refById } from "@/components/studio-app/launch";

export const maxDuration = 300;

import { FREE_GENERATIONS, STUDIO_MODELS } from "@/lib/studio/limits";
const MODELS = new Set<string>(STUDIO_MODELS.map((m) => m.id));

function json(status: number, body: object) {
  return Response.json(body, { status });
}

/**
 * POST /api/studio/generate: designs a new app from an idea with the customer's own Anthropic key.
 * The key comes in the x-anthropic-key header, is used for this run only, and is never stored or logged.
 * The response is NDJSON: one Event per line, then {type:"done", projectId} or {type:"error", message}.
 */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return json(401, { error: "Sign in to generate an app." });

  const apiKey = req.headers.get("x-anthropic-key")?.trim() ?? "";
  if (!/^sk-ant-[\w-]{20,}$/.test(apiKey)) return json(400, { error: "Add your Anthropic API key to generate." });

  const body = (await req.json().catch(() => null)) as { idea?: unknown; reference?: unknown; model?: unknown } | null;
  const idea = typeof body?.idea === "string" ? body.idea.trim() : "";
  if (idea.length < 3 || idea.length > 4000) return json(400, { error: "Describe your app in 3 to 4000 characters." });
  const refApp = typeof body?.reference === "string" ? refById(body.reference) : null;
  const model = typeof body?.model === "string" && MODELS.has(body.model) ? body.model : DEFAULT_MODEL;

  const db = supabaseAdmin();
  const { count, error: countError } = await db.from("studio_generations").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if (countError) return json(500, { error: "Could not check your free generations. Try again." });
  if ((count ?? 0) >= FREE_GENERATIONS) return json(402, { error: "You have used your free generations. Plans are coming soon; editing stays free." });

  let reference: Reference | null = null;
  if (refApp) {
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
        const out = await generateApp({ apiKey, idea, reference, model, emit: send });
        send({ type: "step", text: "Saving your project" });
        const { data: project, error: pErr } = await db
          .from("studio_projects")
          .insert({ user_id: user.id, title: out.plan.appName.slice(0, 120) || "Untitled app", idea, reference_app: refApp?.id ?? null, platform: "both" })
          .select("id")
          .single();
        if (pErr || !project) throw new Error("save project");
        const doc = { plan: out.plan, screens: out.screens.map(({ id, title, html }) => ({ id, title, html })) };
        const { data: version, error: vErr } = await db
          .from("studio_versions")
          .insert({ project_id: project.id, n: 1, doc, author: "ai", note: "First generation" })
          .select("id")
          .single();
        if (vErr || !version) {
          await db.from("studio_projects").delete().eq("id", project.id);
          throw new Error("save version");
        }
        await db.from("studio_generations").insert({ user_id: user.id, project_id: project.id, version_id: version.id, provider: "anthropic", model: out.model, screens: out.screens.length });
        send({ type: "done", projectId: project.id });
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
