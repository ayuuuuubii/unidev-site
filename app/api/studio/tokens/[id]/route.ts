import { currentUser } from "@/lib/supabase/server";
import { ownedProject, versionTokens } from "@/lib/studio/store";

/** GET /api/studio/tokens/[id]: tokens of every version of an app, newest first (owner only). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in." }, { status: 401 });
  const { id } = await params;
  const project = await ownedProject(user.id, id);
  if (!project) return Response.json({ error: "Project not found." }, { status: 404 });
  const versions = await versionTokens(project.id);
  return Response.json({ versions }, { headers: { "cache-control": "private, no-store" } });
}
