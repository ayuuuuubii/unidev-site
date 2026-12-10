import "server-only";
import { supabaseServer } from "@/lib/supabase/server";

export type ProjectCard = { id: string; title: string; reference_app: string | null; updated_at: string; versions: number; colors: string[] };

/**
 * The signed-in customer's studio projects, newest first, with the colours of their latest version for the card.
 * Row level security limits both queries to the customer's own projects.
 */
export async function myProjects(): Promise<ProjectCard[]> {
  const db = await supabaseServer();
  const { data: projects } = await db.from("studio_projects").select("id, title, reference_app, updated_at").order("updated_at", { ascending: false });
  if (!projects?.length) return [];
  const { data: versions } = await db
    .from("studio_versions")
    .select("project_id, n, tokens:doc->plan->tokens")
    .in("project_id", projects.map((p) => p.id))
    .order("n", { ascending: false });
  return projects.map((p) => {
    const mine = (versions ?? []).filter((v) => v.project_id === p.id);
    const t = (mine[0]?.tokens ?? {}) as Record<string, string>;
    const colors = [t.bg, t.primary, t.accent, t.ink].filter((c): c is string => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c));
    return { ...p, versions: mine.length, colors };
  });
}
