import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/account";
import { ownedProject, version } from "@/lib/studio/store";
import { refById } from "@/components/studio-app/launch";
import { StudioShell } from "@/components/studio-app/StudioShell";

export const metadata: Metadata = { title: { absolute: "uniDev Studio" }, robots: { index: false } };

/** /studio/p/[id]: a saved app, opened at its latest version. Only its owner can open it. */
export default async function StudioProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/p/${id}`);
  const project = await ownedProject(user.id, id);
  if (!project) notFound();
  const latest = await version(project.id);
  if (!latest) notFound();
  return (
    <div className="fixed inset-0">
      <StudioShell
        prompt={project.idea}
        refApp={refById(project.reference_app)}
        initial={{ projectId: project.id, n: latest.n, appName: latest.doc.plan.appName, screens: latest.doc.screens, shareId: (project.share_id as string | null) ?? null }}
      />
    </div>
  );
}
