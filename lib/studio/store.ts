import "server-only";
import { randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Doc } from "./pipeline";
import type { Tokens } from "./tokens";
import { FREE_GENERATIONS } from "./limits";

/**
 * Studio project storage. Writes go through the service role (customers cannot write these tables directly), so
 * every function checks that the project belongs to the given user first.
 */
export async function ownedProject(userId: string, projectId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return null;
  const { data } = await supabaseAdmin().from("studio_projects").select("id, title, idea, reference_app, share_id").eq("id", projectId).eq("user_id", userId).maybeSingle();
  return data;
}

export async function version(projectId: string, n?: number) {
  let q = supabaseAdmin().from("studio_versions").select("id, n, doc").eq("project_id", projectId);
  q = n === undefined ? q.order("n", { ascending: false }).limit(1) : q.eq("n", n);
  const { data } = await q.maybeSingle();
  return data as { id: string; n: number; doc: Doc } | null;
}

/** Saves the next version after `prevN`. Fails if another tab saved a version in the meantime (unique n). */
export async function saveVersion(projectId: string, prevN: number, doc: Doc, author: "ai" | "customer", note: string, tokens?: Tokens | null) {
  const counted = tokens ? { tokens_in: Math.round(tokens.input), tokens_out: Math.round(tokens.output), tokens_source: tokens.source } : {};
  const { data, error } = await supabaseAdmin()
    .from("studio_versions")
    .insert({ project_id: projectId, n: prevN + 1, doc, author, note: note.slice(0, 500), ...counted })
    .select("id, n")
    .single();
  if (error || !data) return null;
  return data as { id: string; n: number };
}

/** Every version of a project with its tokens, newest first (for the studio's Tokens panel). */
export async function versionTokens(projectId: string) {
  const { data } = await supabaseAdmin().from("studio_versions").select("n, note, author, created_at, tokens_in, tokens_out, tokens_source").eq("project_id", projectId).order("n", { ascending: false }).limit(50);
  return (data ?? []) as { n: number; note: string | null; author: string; created_at: string; tokens_in: number | null; tokens_out: number | null; tokens_source: "measured" | "estimated" | null }[];
}

/** Free generations the customer has left (website and connector count the same way). */
export async function freeLeft(userId: string) {
  const { count, error } = await supabaseAdmin().from("studio_generations").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("kind", "free");
  if (error) return null;
  return Math.max(0, FREE_GENERATIONS - (count ?? 0));
}

/** Studio designs a uniDev Pro member may make in 30 days on uniDev's LOOP engine (uniDev pays the text model). */
export const PRO_STUDIO_PER_MONTH = () => Math.max(1, Number(process.env.PRO_STUDIO_PER_MONTH) || 100);

/** Pro Studio designs left in the last 30 days. Apps saved by the customer's own agent (MCP) cost uniDev nothing and don't count. */
export async function proLeft(userId: string) {
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  const { count, error } = await supabaseAdmin().from("studio_generations").select("id", { count: "exact", head: true }).eq("user_id", userId).in("kind", ["pro", "site"]).neq("provider", "connector").gte("created_at", since);
  if (error) return null;
  return Math.max(0, PRO_STUDIO_PER_MONTH() - (count ?? 0));
}

/**
 * Saves a newly generated app: the generation that counts against the free ones, the project and its first version.
 * The generation is claimed first: the database refuses it past the free limit (trigger studio_generations_limit),
 * so two generations finishing together can't both pass. If saving fails, the generation is given back.
 */
export async function createProject(opts: { userId: string; idea: string; referenceApp: string | null; doc: Doc; provider: "anthropic" | "openai" | "connector" | "loop"; model: string; tokens?: Tokens | null; kind?: "free" | "pro" | "site" }): Promise<{ id: string } | { error: "limit" | "pro" | "save" }> {
  const db = supabaseAdmin();
  const { data: gen, error: genError } = await db
    .from("studio_generations")
    .insert({ user_id: opts.userId, provider: opts.provider, model: opts.model.slice(0, 100), screens: opts.doc.screens.length, kind: opts.kind ?? "free" })
    .select("id")
    .single();
  if (genError || !gen) return { error: genError?.message.includes("studio_free_limit") ? "limit" : genError?.message.includes("studio_pro_only") ? "pro" : "save" };
  const giveBack = () => db.from("studio_generations").delete().eq("id", gen.id);

  const { data: project, error } = await db
    .from("studio_projects")
    .insert({ user_id: opts.userId, title: opts.doc.plan.appName.slice(0, 120) || "Untitled app", idea: opts.idea.slice(0, 4000), reference_app: opts.referenceApp, platform: "both" })
    .select("id")
    .single();
  if (error || !project) {
    await giveBack();
    return { error: "save" };
  }
  const saved = await saveVersion(project.id, 0, opts.doc, "ai", "First generation", opts.tokens);
  if (!saved) {
    await db.from("studio_projects").delete().eq("id", project.id);
    await giveBack();
    return { error: "save" };
  }
  await db.from("studio_generations").update({ project_id: project.id, version_id: saved.id }).eq("id", gen.id);
  return { id: project.id as string };
}

const TOKEN = /^[A-Za-z0-9_-]{16}$/;

/** Turns the public prototype link on (keeps the existing token) or off. Returns the token, or null when off. */
export async function setShare(userId: string, projectId: string, on: boolean) {
  const project = await ownedProject(userId, projectId);
  if (!project) return { error: "not-found" as const };
  if (on && project.share_id) return { shareId: project.share_id as string };
  const shareId = on ? randomBytes(12).toString("base64url") : null;
  const { error } = await supabaseAdmin().from("studio_projects").update({ share_id: shareId }).eq("id", project.id);
  return error ? { error: "save" as const } : { shareId };
}

/** The app behind a public prototype link, at its latest version, or null if the link is off or unknown. */
export async function sharedApp(token: string) {
  if (!TOKEN.test(token)) return null;
  const { data } = await supabaseAdmin().from("studio_projects").select("id").eq("share_id", token).maybeSingle();
  if (!data) return null;
  return version(data.id as string);
}
