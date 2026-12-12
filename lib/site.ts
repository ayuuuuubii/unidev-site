import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";

/*
 * Site settings edited in the admin (Theme & texts): colours, corner roundness, the announcement and the hero texts.
 * Stored in the site_settings table, cached under the "site" tag; the admin calls revalidateTag("site") on save.
 */

export type Theme = { bg: string; ink: string; violet: string; violetSoft: string; lime: string; deep: string; radius: number };
export type Texts = {
  announcement: string; announcementTag: string;
  heroTitle: string; heroLead: string;
  heroPrimary: string; heroPrimaryHref: string; heroSecondary: string; heroSecondaryHref: string;
  footerTitle: string; footerNote: string;
};

export const DEFAULT_THEME: Theme = { bg: "#f6f4ef", ink: "#0e0e12", violet: "#6d4aff", violetSoft: "#e9e4ff", lime: "#c8f169", deep: "#0b0b10", radius: 1 };
export const DEFAULT_TEXTS: Texts = {
  announcementTag: "New",
  announcement: "uniDev Studio: describe your app, your own AI designs it",
  heroTitle: "Describe your app.\nSee it designed.",
  heroLead: "uniDev Studio designs mobile apps for iPhone and Android from your idea, with your own AI. Two free generations, changes are free.",
  heroPrimary: "Start your app", heroPrimaryHref: "/#prompt",
  heroSecondary: "Use with AI agents", heroSecondaryHref: "/claude",
  footerTitle: "Your next app starts with one sentence.",
  footerNote: "uniDev Studio designs mobile apps for iPhone and Android from your idea, with your own AI. Every app is saved in your account, with its versions.",
};

const anon = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

export async function getSettings(): Promise<{ theme: Theme; texts: Texts }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("site");
  const { data } = await anon().from("site_settings").select("key,value").in("key", ["theme", "texts"]);
  // Empty values fall back to the defaults, so clearing a field never leaves a blank on the site.
  const get = (k: string) => Object.fromEntries(Object.entries((data?.find((r) => r.key === k)?.value ?? {}) as Record<string, unknown>).filter(([, v]) => v !== "" && v != null));
  return { theme: { ...DEFAULT_THEME, ...get("theme") } as Theme, texts: { ...DEFAULT_TEXTS, ...get("texts") } as Texts };
}

const HEX = /^#[0-9a-f]{3,8}$/i;
const hex = (v: string, d: string) => (HEX.test(v) ? v : d);

/** The theme as CSS variables, written into the page head. Only valid hex colours get through. */
export function themeCss(t: Theme) {
  const d = DEFAULT_THEME;
  const r = Math.min(2, Math.max(0, Number(t.radius) || 0));
  return `:root{--mk-bg:${hex(t.bg, d.bg)};--mk-ink:${hex(t.ink, d.ink)};--mk-violet:${hex(t.violet, d.violet)};--mk-violet-soft:${hex(t.violetSoft, d.violetSoft)};--mk-lime:${hex(t.lime, d.lime)};--mk-deep:${hex(t.deep, d.deep)};--mk-r1:${10 * r}px;--mk-r2:${16 * r}px;--mk-r3:${24 * r}px}`;
}

export type PageRow = { slug: string; title: string; kind: "blocks" | "external" | "html"; data: unknown; url: string | null; html: string | null; published: boolean; updated_at: string };

/** A published page made in the admin (cached under "pages"). */
export async function getPage(slug: string): Promise<PageRow | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("pages");
  const { data } = await anon().from("pages").select("slug,title,kind,data,url,html,published,updated_at").eq("slug", slug).eq("published", true).maybeSingle();
  return (data as PageRow) ?? null;
}
