import { currentUser } from "@/lib/supabase/server";
import { ownedProject, saveVersion, version } from "@/lib/studio/store";

/**
 * POST /api/studio/restore {projectId, n}: undo. Brings back version n as a new version on top, so history stays
 * linear and nothing is lost (the restored-over version can itself be restored). No AI call.
 */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to edit your app." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { projectId?: unknown; n?: unknown } | null;
  const project = typeof body?.projectId === "string" ? await ownedProject(user.id, body.projectId) : null;
  if (!project) return Response.json({ error: "Project not found." }, { status: 404 });
  const n = typeof body?.n === "number" && Number.isInteger(body.n) && body.n > 0 ? body.n : 0;
  const [target, latest] = await Promise.all([version(project.id, n), version(project.id)]);
  if (!target || !latest) return Response.json({ error: "That version is no longer kept (the last 50 are)." }, { status: 404 });
  const saved = await saveVersion(project.id, latest.n, target.doc, "customer", `Restored version ${n}`);
  if (!saved) return Response.json({ error: "Could not undo (the project changed in another tab). Reload and try again." }, { status: 409 });
  return Response.json({ n: saved.n, doc: target.doc }, { headers: { "cache-control": "no-store" } });
}
