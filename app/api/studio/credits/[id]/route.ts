import { currentUser } from "@/lib/supabase/server";
import { fontsOf } from "@/lib/library/assist";
import { ownedProject, version } from "@/lib/studio/store";
import { htmlPrint, loopAppOf } from "@/lib/studio/expo";

/** GET /api/studio/credits/[id]: the library resources the app's latest version uses (owner only). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in." }, { status: 401 });
  const { id } = await params;
  const project = await ownedProject(user.id, id);
  if (!project) return Response.json({ error: "Project not found." }, { status: 404 });
  const latest = await version(project.id);
  if (!latest) return Response.json({ error: "Project not found." }, { status: 404 });
  const lib = latest.doc.library ?? null;
  const fonts = lib?.fonts?.length ? lib.fonts : await fontsOf(latest.doc.plan.tokens).catch(() => []);
  // Code export needs a LOOP design; "edited" when the screens changed after LOOP drew them.
  const app = loopAppOf(latest.doc);
  const code = app ? (htmlPrint(latest.doc.screens) === app.html ? "ready" : "edited") : null;
  return Response.json(
    { code, n: latest.n, credits: lib?.credits ?? [], icons: lib?.icons ?? null, fonts, design: lib?.design ?? null, seed: lib?.seed ?? null },
    { headers: { "cache-control": "private, no-store" } },
  );
}
