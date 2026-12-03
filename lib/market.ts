import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";

/*
 * The marketplace catalogue, read from Supabase with the public key (only published products are visible through
 * row level security). Cached with "use cache" so catalogue pages render fast; call revalidateTag("catalog") after
 * editing products.
 */

import type { Format } from "@/lib/format";

export type { Format };
export { money, formatList, FORMAT_LABEL } from "@/lib/format";
export type Kind = "mobile" | "web" | "dashboard";

export type Category = { slug: string; name: string; summary: string; sort: number };

export type Product = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category_slug: string;
  kind: Kind;
  price_cents: number;
  compare_cents: number | null;
  currency: string;
  formats: Format[];
  cover: string;
  gallery: string[];
  demo_url: string | null;
  includes: string[];
  compatibility: string[];
  requirements: string[];
  version: string;
  updated_at: string;
  changelog: string | null;
  is_free: boolean;
  featured: boolean;
  sort: number;
  created_at: string;
};

const PRODUCT_FIELDS =
  "id,slug,title,tagline,description,category_slug,kind,price_cents,compare_cents,currency,formats,cover,gallery,demo_url,includes,compatibility,requirements,version,updated_at,changelog,is_free,featured,sort,created_at";

const anon = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const { data, error } = await anon().from("categories").select("slug,name,summary,sort").order("sort");
  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return data ?? [];
}

export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const { data, error } = await anon().from("products").select(PRODUCT_FIELDS).order("sort");
  if (error) throw new Error(`Could not load products: ${error.message}`);
  return (data ?? []) as Product[];
}

export async function getProduct(slug: string): Promise<Product | null> {
  const all = await getProducts();
  return all.find((p) => p.slug === slug) ?? null;
}

/** Products in the same category first, then the same kind, never the product itself. */
export function relatedTo(product: Product, all: Product[], count = 4): Product[] {
  const others = all.filter((p) => p.id !== product.id);
  const score = (p: Product) => (p.category_slug === product.category_slug ? 2 : 0) + (p.kind === product.kind ? 1 : 0);
  return [...others].sort((a, b) => score(b) - score(a) || a.sort - b.sort).slice(0, count);
}
