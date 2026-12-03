"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { Data } from "@puckeditor/core";
import { requireAdmin } from "@/lib/admin";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Creates an empty page of one kind: blocks (builder), external (Framer / Figma Sites link) or html (pasted). */
export async function createPage(form: FormData) {
  const { supabase } = await requireAdmin();
  const slug = str(form, "slug").toLowerCase();
  const kind = ["blocks", "external", "html"].includes(str(form, "kind")) ? str(form, "kind") : "blocks";
  if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(slug)) redirect("/admin/pages?error=" + encodeURIComponent("Use lowercase letters, numbers and dashes for the address."));
  const { error } = await supabase.from("pages").insert({ slug, title: str(form, "title") || slug, kind, data: kind === "blocks" ? { root: { props: {} }, content: [] } : null });
  if (error) redirect("/admin/pages?error=" + encodeURIComponent(error.code === "23505" ? "A page with this address already exists." : error.message));
  redirect(`/admin/pages/${slug}`);
}

/** Saves a builder page from the editor. Called from the client with the editor's data. */
export async function saveBlocks(slug: string, title: string, data: Data, publish: boolean) {
  const { supabase } = await requireAdmin();
  if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(slug)) throw new Error("Bad page address");
  const row: Record<string, unknown> = { slug, title: title || slug, kind: "blocks", data, updated_at: new Date().toISOString() };
  if (publish) row.published = true;
  const { error } = await supabase.from("pages").upsert(row, { onConflict: "slug" });
  if (error) return { ok: false, message: error.message };
  updateTag("pages");
  return { ok: true, message: publish ? "Published. The page is live." : "Saved as a draft." };
}

/** Saves an external (Framer / Figma Sites) or pasted-HTML page. */
export async function saveOther(form: FormData) {
  const { supabase } = await requireAdmin();
  const slug = str(form, "slug");
  const url = str(form, "url");
  if (url && !/^https:\/\//i.test(url)) redirect(`/admin/pages/${slug}?error=` + encodeURIComponent("The address must start with https://"));
  const { error } = await supabase.from("pages").update({
    title: str(form, "title") || slug, url: url || null, html: str(form, "html") || null,
    published: form.get("published") === "on", updated_at: new Date().toISOString(),
  }).eq("slug", slug);
  if (error) redirect(`/admin/pages/${slug}?error=` + encodeURIComponent(error.message));
  updateTag("pages");
  redirect(`/admin/pages/${slug}?saved=1`);
}

export async function setPublished(form: FormData) {
  const { supabase } = await requireAdmin();
  const slug = str(form, "slug");
  await supabase.from("pages").update({ published: form.get("published") === "1" }).eq("slug", slug);
  updateTag("pages");
  redirect("/admin/pages");
}

export async function deletePage(form: FormData) {
  const { supabase } = await requireAdmin();
  const slug = str(form, "slug");
  await supabase.from("pages").delete().eq("slug", slug);
  updateTag("pages");
  redirect("/admin/pages");
}
