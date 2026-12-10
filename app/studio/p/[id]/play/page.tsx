import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/account";
import { ownedProject, version } from "@/lib/studio/store";
import { protoScreens } from "@/lib/studio/proto";
import { Prototype } from "@/components/studio-app/Prototype";
import { SharePanel } from "@/components/studio-app/SharePanel";

export const metadata: Metadata = { title: { absolute: "Prototype · uniDev Studio" }, robots: { index: false } };

/** /studio/p/[id]/play: the owner's clickable prototype of their app, with the share link and its QR code. */
export default async function OwnerPlayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/p/${id}/play`);
  const project = await ownedProject(user.id, id);
  if (!project) notFound();
  const latest = await version(project.id);
  if (!latest) notFound();
  return (
    <Prototype
      appName={latest.doc.plan.appName}
      screens={protoScreens(latest.doc)}
      backHref={`/studio/p/${project.id}`}
      aside={<SharePanel projectId={project.id} initial={(project.share_id as string | null) ?? null} />}
    />
  );
}
