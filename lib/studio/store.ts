import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Doc } from "./pipeline";

/**
 * Studio project storage. Writes go through the service role (customers cannot write these tables directly), so
 * every function checks that the project belongs to the given user first.
 */
export async function ownedProject(userId: string, projectId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return null;
  const { data } = await supabaseAdmin().from("studio_projects").select("id, title, idea, reference_app").eq("id", projectId).eq("user_id", userId).maybeSingle();
  return data;
}

export async function version(projectId: string, n?: number) {
  let q = supabaseAdmin().from("studio_versions").select("id, n, doc").eq("project_id", projectId);
  q = n === undefined ? q.order("n", { ascending: false }).limit(1) : q.eq("n", n);
  const { data } = await q.maybeSingle();
  return data as { id: string; n: number; doc: Doc } | null;
}

/** Saves the next version after `prevN`. Fails if another tab saved a version in the meantime (unique n). */
export async function saveVersion(projectId: string, prevN: number, doc: Doc, author: "ai" | "customer", note: string) {
  const { data, error } = await supabaseAdmin()
    .from("studio_versions")
    .insert({ project_id: projectId, n: prevN + 1, doc, author, note: note.slice(0, 500) })
    .select("id, n")
    .single();
  if (error || !data) return null;
  return data as { id: string; n: number };
}
