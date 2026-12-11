import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Read side of the library for pages. Everything goes through the locked-down public.library_* functions and is
 * cached ("library" tag; the sync route revalidates it after an import). Pages never load whole datasets: every
 * list is a server-side page of at most 60 cards / 240 icons.
 */

export type Card = {
  slug: string; title: string; description: string | null; category: string; subcategory: string | null; tags: string[];
  framework: string | null; type: string; author: string | null; license: string | null; pricing: string; renderable: boolean;
  website_url: string | null; github_url?: string | null; source: string; tailwind: boolean; tw4?: boolean; full?: boolean; stars?: number | null; preview: { html?: string; css?: string } | null;
};
export type Category = { slug: string; name: string; parent: string | null; position: number; count: number };
export type Source = { id: string; name: string; url: string; license: string | null; license_url: string | null; attribution: string | null; last_synced_at: string | null; last_status: string | null };
export type Overview = {
  categories: Category[];
  totals: { resources: number; icons: number; icon_sets: number; fonts: number; colors: number };
  frameworks: Record<string, number>;
  sources: Source[];
};
export type SearchParams = { q?: string; category?: string; sub?: string; framework?: string; type?: string; license?: string; pricing?: string; source?: string; sort?: string; limit?: number; offset?: number };
export type SearchResult = { total: number; capped: boolean; items: Card[] };
export type ResourceDetail = {
  resource: Card & { id: number; external_id: string; github_url: string | null; documentation_url: string | null; preview_url: string | null; install_command: string | null; attribution: string | null; author_url: string | null; meta: Record<string, unknown>; views: number; favorites: number; created_at: string; updated_at: string; last_synced_at: string; tags: string[]; resource_type: string; source_id: string; language: string | null };
  files: { path: string; kind: string; content: string }[];
  source: { id: string; name: string; url: string; license: string | null; license_url: string | null; attribution: string | null };
  related: Card[];
};
export type IconSet = { prefix: string; name: string; total: number; imported: number; author: string | null; author_url: string | null; license: string | null; license_spdx: string | null; license_url: string | null; category: string | null; samples: string[]; palette: boolean };
export type Icon = { prefix: string; name: string; body: string; width: number; height: number };
export type Font = { id: string; family: string; category: string | null; subsets: string[]; weights: number[]; styles: string[]; def_subset: string | null; variable: boolean; license: string | null; type: string | null; last_modified: string | null };
export type Color = { name: string; hex: string };

async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabaseAdmin().rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T;
}

const clean = <T extends Record<string, unknown>>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== "")) as Partial<T>;

export async function getOverview(): Promise<Overview> {
  "use cache";
  cacheLife("hours");
  cacheTag("library");
  return call<Overview>("library_overview");
}

export async function searchResources(p: SearchParams): Promise<SearchResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag("library");
  return call<SearchResult>("library_search", { p: clean(p) });
}

export async function getResource(slug: string): Promise<ResourceDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("library");
  return call<ResourceDetail | null>("library_resource", { p_slug: slug });
}

export async function trackView(slug: string) {
  await call("library_track_view", { p_slug: slug }).catch(() => {});
}

export async function getIconSets(): Promise<IconSet[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("library");
  return call<IconSet[]>("library_icon_sets_list");
}

export async function searchIcons(p: { q?: string; prefix?: string; limit?: number; offset?: number }): Promise<{ total: number; items: Icon[] }> {
  "use cache";
  cacheLife("hours");
  cacheTag("library");
  return call("library_icons", { p: clean(p) });
}

export async function searchFonts(p: { q?: string; category?: string; limit?: number; offset?: number }): Promise<{ total: number; items: Font[]; categories: Record<string, number> }> {
  "use cache";
  cacheLife("hours");
  cacheTag("library");
  return call("library_fonts", { p: clean(p) });
}

export async function searchColors(p: { q?: string; limit?: number; offset?: number }): Promise<{ total: number; items: Color[] }> {
  "use cache";
  cacheLife("hours");
  cacheTag("library");
  return call("library_colors", { p: clean(p) });
}

export async function favoritesOf(userId: string): Promise<{ resources: Card[]; items: { kind: string; item: string }[] }> {
  return call("library_favorites_of", { p_user: userId });
}

export async function isFavorite(userId: string, kind: string, item: string) {
  const { resources, items } = await favoritesOf(userId);
  if (kind === "resource") return (resources ?? []).some((r) => r.slug === item);
  return (items ?? []).some((f) => f.kind === kind && f.item === item);
}

export async function toggleFavorite(userId: string, kind: "resource" | "icon" | "font" | "color", item: string) {
  return call<boolean>("library_favorite_toggle", { p_user: userId, p_kind: kind, p_item: item });
}

/** Display helpers shared by pages. */
export const FRAMEWORK_LABEL: Record<string, string> = {
  "html-css": "HTML + CSS", tailwind: "Tailwind CSS", react: "React", vue: "Vue", "react-native": "React Native", svelte: "Svelte", angular: "Angular",
};
export const TYPE_LABEL: Record<string, string> = { component: "Component", block: "Block", registry: "Library", template: "Template", resource: "Resource" };
export const PAGE_SIZE = 24;

export function topCategories(o: Overview) {
  return o.categories.filter((c) => !c.parent && c.count > 0);
}
export function subcategoriesOf(o: Overview, parent: string) {
  return o.categories.filter((c) => c.parent === parent && c.count > 0);
}
export function categoryBySlug(o: Overview, slug: string) {
  return o.categories.find((c) => c.slug === slug) ?? null;
}

/* Collections (private to their owner; the user id always comes from the verified session). */
export type CollectionSummary = { id: string; name: string; description: string | null; updated_at: string; count: number; covers: Card[] };
export type CollectionDetail = { id: string; name: string; description: string | null; updated_at: string; resources: Card[]; items: { kind: string; item: string }[] };
export const collectionsOf = (userId: string) => call<CollectionSummary[]>("library_collections_of", { p_user: userId });
export const collectionGet = (userId: string, id: string) => call<CollectionDetail | null>("library_collection_get", { p_user: userId, p_id: id });
export const collectionSave = (userId: string, id: string | null, name: string, description: string | null) =>
  call<string>("library_collection_save", { p_user: userId, p_id: id, p_name: name, p_description: description });
export const collectionDelete = (userId: string, id: string) => call<boolean>("library_collection_delete", { p_user: userId, p_id: id });
export const collectionToggle = (userId: string, id: string, kind: string, item: string) =>
  call<boolean>("library_collection_toggle", { p_user: userId, p_id: id, p_kind: kind, p_item: item });
export const itemCollections = (userId: string, kind: string, item: string) =>
  call<{ id: string; name: string; has: boolean }[]>("library_item_collections", { p_user: userId, p_kind: kind, p_item: item });
