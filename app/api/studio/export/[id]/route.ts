import { currentUser } from "@/lib/supabase/server";
import { fontsOf } from "@/lib/library/assist";
import { creditsMarkdown, exportFiles, licensesText, zip } from "@/lib/studio/export";
import { expoFiles, htmlPrint, loopAppOf } from "@/lib/studio/expo";
import { ownedProject, version } from "@/lib/studio/store";

/**
 * GET /api/studio/export/[id]: the customer's app as a zip. Only the project's owner can download it.
 * - default: the screens as HTML, an index, CREDITS.md, LICENSES.txt.
 * - `?format=expo`: a React Native (Expo) project, for designs made with LOOP.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to export your app." }, { status: 401 });
  const { id } = await params;
  const project = await ownedProject(user.id, id);
  if (!project) return Response.json({ error: "Project not found." }, { status: 404 });
  const latest = await version(project.id);
  if (!latest) return Response.json({ error: "Project not found." }, { status: 404 });
  const doc = latest.doc;
  const fonts = doc.library?.fonts?.length ? doc.library.fonts : await fontsOf(doc.plan.tokens).catch(() => []);
  const base = (doc.plan.appName || "app").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "app";

  let files;
  let file = `${base}-v${latest.n}.zip`;
  if (new URL(req.url).searchParams.get("format") === "expo") {
    const app = loopAppOf(doc);
    if (!app) return Response.json({ error: "Code export works for designs made with LOOP. Generate this app again to export it as code." }, { status: 409 });
    const edited = htmlPrint(doc.screens) !== app.html;
    // LOOP's icons come from an open-source set whose notice must travel with the code.
    const ICON_SETS: Record<string, { license: string; url: string }> = { lucide: { license: "ISC", url: "https://lucide.dev" }, tabler: { license: "MIT", url: "https://tabler.io/icons" }, ph: { license: "MIT", url: "https://phosphoricons.com" } };
    const set = ICON_SETS[app.icons.prefix];
    const lib = { seed: app.seed, credits: doc.library?.credits ?? [], icons: set ? { set: app.icons.name, ...set } : null, fonts };
    files = [
      ...expoFiles(app, doc.plan.appName || "My app", doc.plan.summary ?? "", edited),
      { name: "CREDITS.md", text: creditsMarkdown(doc.plan.appName || "app", lib, fonts) },
      { name: "LICENSES.txt", text: licensesText(lib, fonts) },
    ];
    file = `${base}-expo-v${latest.n}.zip`;
  } else {
    files = exportFiles(doc, fonts);
  }
  return new Response(zip(files), {
    headers: { "content-type": "application/zip", "content-disposition": `attachment; filename="${file}"`, "cache-control": "private, no-store" },
  });
}
