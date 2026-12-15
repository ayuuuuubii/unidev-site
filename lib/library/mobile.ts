import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { MobileCardItem } from "@/components/library/MobileCard";

/** Mobile library: transitions, motion, UI and UX for iOS and Android, by language. Read through public.library_mobile. */
export type MobileItem = {
  id: number; slug: string; title: string; summary: string;
  section: "transitions" | "motion" | "ui" | "ux"; topic: string; platforms: string[];
  language: "react-native" | "swiftui" | "compose" | "flutter"; stack: string[];
  kind: "kit" | "component" | "effect" | "screen" | "template"; author: string | null;
  github_url: string | null; docs_url: string | null; license: string; stars: number | null;
  preview_video_url: string | null; live_preview_url: string | null; status: "draft" | "published";
};

export const SECTIONS = [
  { id: "transitions", label: "Transitions", line: "How one screen hands over to the next: sheets, headers, cards that open into a page." },
  { id: "motion", label: "Motion", line: "Small moves that answer a tap, a drag or a swipe, so the app feels alive." },
  { id: "ui", label: "UI", line: "Tab bars, sheets and paywalls in the latest iOS and Android look." },
  { id: "ux", label: "UX", line: "Patterns that make a flow feel quick and clear: loading, swiping, paying." },
] as const;

export const LANGUAGES = [
  { id: "react-native", label: "React Native" },
  { id: "swiftui", label: "SwiftUI" },
  { id: "compose", label: "Jetpack Compose" },
  { id: "flutter", label: "Flutter" },
] as const;

export const KIND_LABEL: Record<MobileItem["kind"], string> = { kit: "Kit", component: "Component", effect: "Effect", screen: "Screen", template: "Template" };

/** Drafts are shown while building (development and Vercel previews), never on the production site. */
export const showDrafts = () => process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV === "preview";

export async function getMobileItems(drafts: boolean): Promise<MobileItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("library");
  const { data, error } = await supabaseAdmin().rpc("library_mobile", { p_drafts: drafts });
  if (error) throw new Error(`library_mobile: ${error.message}`);
  return (data ?? []) as MobileItem[];
}

/** The plain props a card needs (labels resolved on the server). */
export function toCard(i: MobileItem): MobileCardItem {
  return {
    slug: i.slug, title: i.title, summary: i.summary, section: i.section, language: i.language, topic: i.topic,
    sectionLabel: SECTIONS.find((s) => s.id === i.section)?.label ?? i.section,
    languageLabel: LANGUAGES.find((l) => l.id === i.language)?.label ?? i.language,
    kindLabel: KIND_LABEL[i.kind] ?? i.kind,
    platforms: i.platforms, stack: i.stack, author: i.author, license: i.license, stars: i.stars,
    github_url: i.github_url, preview_video_url: i.preview_video_url, live_preview_url: i.live_preview_url, draft: i.status === "draft",
  };
}
