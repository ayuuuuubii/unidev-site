import type { Metadata } from "next";
import { StudioNew } from "@/components/studio-app/StudioNew";

export const metadata: Metadata = { title: { absolute: "New app · uniDev Studio" }, robots: { index: false } };

/** /studio/new opened directly (reload, shared link, back from sign-up): the studio without the transition. */
export default function StudioNewPage() {
  return <StudioNew />;
}
