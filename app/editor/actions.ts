"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { sanitizeDoc, type HomeDoc } from "@/components/home/doc";

/*
 * Live editor backend. Every call checks the admin first, and the database's is_admin() policies are the real lock.
 * Documents are sanitized before they are stored (doc.ts), and again when the site reads them.
 */

const SLUG = "home";
type Result<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; message: string };

export async function saveDraft(input: HomeDoc): Promise<Result> {
  const { supabase } = await requireAdmin("/editor");
  const doc = sanitizeDoc(input);
  if (!doc) return { ok: false, message: "The page could not be read. Nothing was saved." };
  const { error } = await supabase.from("site_doc_drafts").upsert({ slug: SLUG, doc, updated_at: new Date().toISOString() });
  return error ? { ok: false, message: error.message } : { ok: true, message: "Draft saved." };
}

export async function publish(input: HomeDoc, note: string): Promise<Result<{ updatedAt: string }>> {
  const { supabase } = await requireAdmin("/editor");
  const clean = sanitizeDoc(input);
  if (!clean) return { ok: false, message: "The page could not be read. Nothing was published." };
  const now = new Date().toISOString();
  const doc = { ...clean, updatedAt: now };
  const live = await supabase.from("site_docs").upsert({ slug: SLUG, doc, published_at: now });
  if (live.error) return { ok: false, message: live.error.message };
  await supabase.from("site_doc_versions").insert({ slug: SLUG, doc, note: note.slice(0, 140) || null });
  await supabase.from("site_doc_drafts").upsert({ slug: SLUG, doc, updated_at: now });
  updateTag("home-doc");
  return { ok: true, data: { updatedAt: now }, message: "Published. The page is live." };
}

export async function listVersions(): Promise<Result<{ id: number; note: string | null; created_at: string }[]>> {
  const { supabase } = await requireAdmin("/editor");
  const { data, error } = await supabase.from("site_doc_versions").select("id,note,created_at").eq("slug", SLUG).order("created_at", { ascending: false }).limit(40);
  return error ? { ok: false, message: error.message } : { ok: true, data: data ?? [] };
}

export async function getVersion(id: number): Promise<Result<HomeDoc>> {
  const { supabase } = await requireAdmin("/editor");
  const { data, error } = await supabase.from("site_doc_versions").select("doc").eq("id", id).eq("slug", SLUG).maybeSingle();
  const doc = data ? sanitizeDoc(data.doc) : null;
  return error || !doc ? { ok: false, message: error?.message ?? "This version could not be read." } : { ok: true, data: doc };
}

const IMAGE_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif", "image/svg+xml": "svg" };

/** Uploads a picture to the public "media" bucket (site/ folder) and returns its address. */
export async function uploadImage(form: FormData): Promise<Result<{ url: string }>> {
  const { supabase } = await requireAdmin("/editor");
  const file = form.get("file");
  if (!(file instanceof File)) return { ok: false, message: "Choose a picture first." };
  const ext = IMAGE_TYPES[file.type];
  if (!ext) return { ok: false, message: "Use a PNG, JPG, WebP, AVIF, GIF or SVG picture." };
  if (file.size > 8 * 1024 * 1024) return { ok: false, message: "This picture is over 8 MB. Use a smaller one." };
  const path = `site/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) return { ok: false, message: error.message };
  return { ok: true, data: { url: supabase.storage.from("media").getPublicUrl(path).data.publicUrl } };
}
