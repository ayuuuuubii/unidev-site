import type { Metadata } from "next";
import { StartStudio } from "@/components/showcase/StartStudio";

export const metadata: Metadata = {
  title: { absolute: "New project · uniDev Studio" },
  description: "Describe an app, choose a reference, and start designing with Parresseux.",
  alternates: { canonical: "/studio" },
};

export default function StudioPage() {
  return <StartStudio />;
}
