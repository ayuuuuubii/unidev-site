import "server-only";
import { notFound, redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

/**
 * The signed-in admin and a Supabase client acting as them. Admin writes go through this client, so the database's
 * own rules (is_admin() policies) are the real lock; anyone else gets a 404, as if /admin didn't exist.
 */
export async function requireAdmin(next = "/admin") {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/login?next=${encodeURIComponent(next)}`);
  const { data: ok } = await supabase.rpc("is_admin");
  if (!ok) notFound();
  return { user: data.user, supabase };
}
