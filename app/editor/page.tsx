import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin";
import { sanitizeDoc } from "@/components/home/doc";
import { getHomeDoc, upgradeDoc } from "@/components/home/load";
import { Editor } from "@/components/editor/Editor";

export const metadata: Metadata = { title: { absolute: "Editor · uniDev Studio" }, robots: { index: false } };

export default function EditorPage() {
  return (
    <Suspense fallback={<div style={{ position: "fixed", inset: 0, background: "#0f0f12" }} />}>
      <Load />
    </Suspense>
  );
}

async function Load() {
  const { supabase } = await requireAdmin("/editor");
  const [{ data: draft }, live] = await Promise.all([supabase.from("site_doc_drafts").select("doc,updated_at").eq("slug", "home").maybeSingle(), getHomeDoc()]);
  const clean = draft ? sanitizeDoc(draft.doc) : null;
  const draftDoc = clean && upgradeDoc(clean);
  // Open the draft if it is newer than what is live; otherwise start from the live page.
  const start = draftDoc && draftDoc === clean && Date.parse(draft!.updated_at) > Date.parse(live.updatedAt) ? draftDoc : live;
  return <Editor initial={start} live={live} dev={process.env.NODE_ENV === "development"} />;
}
