import type { Metadata } from "next";
import { HomePage } from "@/components/home/HomePage";
import { getHomeDoc } from "@/components/home/load";

export const metadata: Metadata = {
  title: { absolute: "uniDev Studio: build iPhone and Android apps with AI" },
  alternates: { canonical: "/" },
};

/** /studio shows the same page as the home page. */
export default async function StudioPage() {
  return <HomePage doc={await getHomeDoc()} />;
}
