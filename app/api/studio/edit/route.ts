import { currentUser } from "@/lib/supabase/server";
import { DEFAULT_MODEL, editApp, explain, type Event, type Target } from "@/lib/studio/pipeline";
import { STUDIO_MODELS } from "@/lib/studio/limits";
import { ownedProject, saveVersion, version } from "@/lib/studio/store";
import { libraryHooks } from "@/lib/library/assist";

export const maxDuration = 300;
const MODELS = new Set<string>(STUDIO_MODELS.map((m) => m.id));

/**
 * POST /api/studio/edit: applies one chat instruction to the customer's saved app with their own Anthropic key
 * (x-anthropic-key, never stored) and saves the result as a new version. Edits are free: they do not count as
 * generations. NDJSON like /api/studio/generate, ending with {type:"done", n} or {type:"error", message}.
 */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to edit your app." }, { status: 401 });
  const apiKey = req.headers.get("x-anthropic-key")?.trim() ?? "";
  if (!/^sk-ant-[\w-]{20,}$/.test(apiKey)) return Response.json({ error: "Add your Anthropic API key to edit." }, { status: 400 });

  const body = (await req.json().catch(() => null)) as { projectId?: unknown; instruction?: unknown; model?: unknown; target?: unknown } | null;
  const instruction = typeof body?.instruction === "string" ? body.instruction.trim() : "";
  if (instruction.length < 2 || instruction.length > 2000) return Response.json({ error: "Describe the change in 2 to 2000 characters." }, { status: 400 });
  const project = typeof body?.projectId === "string" ? await ownedProject(user.id, body.projectId) : null;
  if (!project) return Response.json({ error: "Project not found." }, { status: 404 });
  const current = await version(project.id);
  if (!current) return Response.json({ error: "This project has no screens yet." }, { status: 409 });
  const model = typeof body?.model === "string" && MODELS.has(body.model) ? body.model : DEFAULT_MODEL;
  const target = readTarget(body?.target);

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      const send = (e: Event | { type: "done"; n: number } | { type: "error"; message: string }) => ctrl.enqueue(enc.encode(JSON.stringify(e) + "\n"));
      try {
        const out = await editApp({ apiKey, doc: current.doc, instruction, target, model, emit: send, library: libraryHooks(user.id) });
        if (!out.changed.length) return send({ type: "done", n: current.n });
        const saved = await saveVersion(project.id, current.n, out.doc, "ai", instruction, { ...out.usage, source: "measured" });
        if (!saved) send({ type: "error", message: "Your change could not be saved (the project changed in another tab). Reload and try again." });
        else send({ type: "done", n: saved.n });
      } catch (err) {
        send({ type: "error", message: explain(err) });
      } finally {
        ctrl.close();
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}

/** The screen or element the customer selected on the board (optional; anything malformed is ignored). */
function readTarget(v: unknown): Target | undefined {
  if (!v || typeof v !== "object") return undefined;
  const t = v as { screenId?: unknown; element?: unknown };
  if (typeof t.screenId !== "string" || t.screenId.length > 100) return undefined;
  const e = t.element as { path?: unknown; label?: unknown; tag?: unknown; html?: unknown } | undefined;
  const str = (x: unknown, max: number) => (typeof x === "string" ? x.slice(0, max) : "");
  if (!e || typeof e !== "object" || typeof e.path !== "string") return { screenId: t.screenId };
  return { screenId: t.screenId, element: { path: str(e.path, 600), label: str(e.label, 120), tag: str(e.tag, 20).replace(/[^a-z0-9-]/gi, ""), html: str(e.html, 1500) } };
}
