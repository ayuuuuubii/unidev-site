import type { Metadata } from "next";
import { getHomeDoc, CODE_DOC } from "@/components/home/load";
import { withDefaults, type SectionType } from "@/components/home/doc";
import { Showcase } from "@/components/showcase/Showcase";

export const metadata: Metadata = {
  title: { absolute: "uniDev Studio — Design your mobile app with AI" },
  description: "Explore six working apps, then build your own with Parresseux. Preview on iPhone and Android and take your designs into Figma or React Native.",
  alternates: { canonical: "/" },
};

export default async function Home() {
  const doc = process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ? await getHomeDoc() : CODE_DOC;
  const section = (type: SectionType) => withDefaults(doc.sections.find(s => s.type === type) ??
    { type, id: type, props: {} }).props;
  return <Showcase pricing={section("pricing")} faq={section("faq")} />;
}
