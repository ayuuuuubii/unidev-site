import type { Metadata } from "next";
import { HomePage } from "@/components/home/HomePage";

export const metadata: Metadata = {
  title: { absolute: "uniDev Studio: build iPhone and Android apps with AI" },
  alternates: { canonical: "/" },
};

/** /studio shows the same page as the home page. */
export default function StudioPage() {
  return <HomePage />;
}
