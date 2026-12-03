"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { DEFAULT_TEXTS, DEFAULT_THEME } from "@/lib/site";

export async function saveSettings(form: FormData) {
  const { supabase } = await requireAdmin();
  const hex = (k: string, d: string) => { const v = String(form.get(k) ?? ""); return /^#[0-9a-f]{6}$/i.test(v) ? v : d; };
  const theme = form.get("reset_theme") === "on" ? DEFAULT_THEME : {
    bg: hex("bg", DEFAULT_THEME.bg), ink: hex("ink", DEFAULT_THEME.ink), violet: hex("violet", DEFAULT_THEME.violet),
    violetSoft: hex("violetSoft", DEFAULT_THEME.violetSoft), lime: hex("lime", DEFAULT_THEME.lime), deep: hex("deep", DEFAULT_THEME.deep),
    radius: Math.min(2, Math.max(0, Number(form.get("radius")) || 0)),
  };
  const texts = Object.fromEntries(Object.keys(DEFAULT_TEXTS).map((k) => [k, String(form.get(`t_${k}`) ?? "").slice(0, 600)]));
  const now = new Date().toISOString();
  const { error } = await supabase.from("site_settings").upsert([
    { key: "theme", value: theme, updated_at: now },
    { key: "texts", value: texts, updated_at: now },
  ]);
  if (error) throw new Error(error.message);
  updateTag("site");
  redirect("/admin/theme?saved=1");
}
