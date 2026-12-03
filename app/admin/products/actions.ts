"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { isStorageKey, isZipName } from "@/lib/files";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const lines = (f: FormData, k: string) => str(f, k).split("\n").map((s) => s.trim()).filter(Boolean);
const cents = (v: string) => Math.max(0, Math.round(Number(v.replace(",", ".")) * 100) || 0);

/** Creates or updates a product, its Figma link and its ZIP. Writes go through the admin's own session (RLS). */
export async function saveProduct(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(form, "id");
  const back = (q: string) => redirect(`/admin/products/${id || "new"}?${q}`);

  const slug = str(form, "slug").toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,79}$/.test(slug)) back("error=" + encodeURIComponent("The address (slug) can only use lowercase letters, numbers and dashes."));
  let gallery: string[] = [];
  try { gallery = (JSON.parse(str(form, "gallery") || "[]") as unknown[]).map(String).filter(Boolean); } catch { /* keep empty */ }
  const isFree = form.get("is_free") === "on";
  const row = {
    slug,
    title: str(form, "title"),
    tagline: str(form, "tagline"),
    description: str(form, "description"),
    category_slug: str(form, "category_slug"),
    kind: ["mobile", "web", "dashboard"].includes(str(form, "kind")) ? str(form, "kind") : "web",
    price_cents: isFree ? 0 : cents(str(form, "price")),
    compare_cents: str(form, "compare") ? cents(str(form, "compare")) || null : null,
    is_free: isFree,
    featured: form.get("featured") === "on",
    status: form.get("published") === "on" ? "published" : "draft",
    sort: Number(str(form, "sort")) || 0,
    version: str(form, "version") || "1.0.0",
    demo_url: str(form, "demo_url") || null,
    cover: str(form, "cover"),
    gallery,
    formats: ["zip", "figma"].filter((f) => form.get(`format_${f}`) === "on"),
    includes: lines(form, "includes"),
    compatibility: lines(form, "compatibility"),
    requirements: lines(form, "requirements"),
    changelog: str(form, "changelog") || null,
    updated_at: new Date().toISOString().slice(0, 10),
  };
  if (!row.title || !row.cover || !row.category_slug) back("error=" + encodeURIComponent("Title, category and cover image are required."));
  if (!row.formats.length) row.formats = ["zip"];

  const saved = id
    ? await supabase.from("products").update(row).eq("id", id).select("id").single()
    : await supabase.from("products").insert(row).select("id").single();
  if (saved.error || !saved.data) back("error=" + encodeURIComponent(saved.error?.message ?? "Could not save."));
  const pid = saved.data!.id as string;

  const zip = str(form, "zip_key");
  const figma = str(form, "figma_url");
  const files: Record<string, string | null> = { product_id: pid, figma_url: /^https:\/\//.test(figma) ? figma : null };
  if (zip && (isZipName(zip) || isStorageKey(zip))) files.zip_storage_key = zip;
  const f = await supabase.from("product_files").upsert(files, { onConflict: "product_id" });
  if (f.error) redirect(`/admin/products/${pid}?error=${encodeURIComponent("Saved, but the files could not be updated: " + f.error.message)}`);

  updateTag("catalog");
  redirect(`/admin/products/${pid}?saved=1`);
}
