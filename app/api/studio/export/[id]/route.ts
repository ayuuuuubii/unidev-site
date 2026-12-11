import { currentUser } from "@/lib/supabase/server";
import { fontsOf } from "@/lib/library/assist";
import { exportFiles, zip } from "@/lib/studio/export";
import { ownedProject, version } from "@/lib/studio/store";

/**
 * GET /api/studio/export/[id]: the customer's app as a zip (screens, index, CREDITS.md, LICENSES.txt).
 * Only the project's owner can download it.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to export your app." }, { status: 401 });
  const { id } = await params;
  const project = await ownedProject(user.id, id);
  if (!project) return Response.json({ error: "Project not found." }, { status: 404 });
  const latest = await version(project.id);
  if (!latest) return Response.json({ error: "Project not found." }, { status: 404 });
  const doc = latest.doc;
  const fonts = doc.library?.fonts?.length ? doc.library.fonts : await fontsOf(doc.plan.tokens).catch(() => []);
  const bytes = zip(exportFiles(doc, fonts));
  const file = `${(doc.plan.appName || "app").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "app"}-v${latest.n}.zip`;
  return new Response(bytes, {
    headers: { "content-type": "application/zip", "content-disposition": `attachment; filename="${file}"`, "cache-control": "private, no-store" },
  });
}
