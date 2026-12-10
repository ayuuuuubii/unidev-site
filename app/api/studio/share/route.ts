import { currentUser } from "@/lib/supabase/server";
import { setShare } from "@/lib/studio/store";

/**
 * POST /api/studio/share {projectId, on}: turns the public prototype link of the customer's app on or off.
 * Answers {shareId} (null when off). Anyone with the link can view the prototype, nothing else.
 */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to share your app." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { projectId?: unknown; on?: unknown } | null;
  if (typeof body?.projectId !== "string" || typeof body.on !== "boolean") return Response.json({ error: "Bad request." }, { status: 400 });
  const out = await setShare(user.id, body.projectId, body.on);
  if ("error" in out) return Response.json({ error: out.error === "not-found" ? "Project not found." : "Could not save. Try again." }, { status: out.error === "not-found" ? 404 : 500 });
  return Response.json({ shareId: out.shareId });
}
