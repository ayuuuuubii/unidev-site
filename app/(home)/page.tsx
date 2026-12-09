import type { Metadata } from "next";
import { HomePage } from "@/components/home/HomePage";
import { getHomeDoc } from "@/components/home/load";

export const metadata: Metadata = {
  title: { absolute: "uniDev Studio: build iPhone and Android apps with AI" },
  description: "Describe your app in plain language. uniDev Studio designs it, previews it on iPhone and Android, and gives you the Figma file and React Native code.",
};

export default async function Home() {
  return <HomePage doc={await getHomeDoc()} />;
}
