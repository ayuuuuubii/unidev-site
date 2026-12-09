import type { Metadata } from "next";
import { CanvasHost } from "@/components/editor/CanvasHost";

export const metadata: Metadata = { title: { absolute: "Canvas · uniDev Studio" }, robots: { index: false } };

/** The page inside the editor's frame. It shows only the document the editor (same origin) sends it. */
export default function CanvasPage() {
  return <CanvasHost />;
}
