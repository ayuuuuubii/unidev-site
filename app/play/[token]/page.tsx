import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { sharedApp } from "@/lib/studio/store";
import { Prototype, SelfQR } from "@/components/studio-app/Prototype";
import { protoScreens } from "@/lib/studio/proto";

export const metadata: Metadata = { title: { absolute: "App prototype · uniDev Studio" }, robots: { index: false, follow: false } };

/** /play/[token]: the public, clickable prototype of an app its owner chose to share. View only. */
export default function PlayPage({ params }: { params: Promise<{ token: string }> }) {
  // The shared app is read per request (cacheComponents): it streams in behind this boundary.
  return (
    <Suspense fallback={null}>
      <SharedPrototype params={params} />
    </Suspense>
  );
}

async function SharedPrototype({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const app = await sharedApp(token);
  if (!app) notFound();
  return <Prototype appName={app.doc.plan.appName} screens={protoScreens(app.doc)} aside={<SelfQR />} />;
}
