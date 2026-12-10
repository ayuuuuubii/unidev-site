import { currentUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { FREE_GENERATIONS } from "@/lib/studio/limits";


/** GET /api/studio/me: whether the customer is signed in, and how many free generations they have left. */
export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ signedIn: false, left: 0 }, { headers: { "cache-control": "no-store" } });
  const { count } = await supabaseAdmin().from("studio_generations").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  return Response.json({ signedIn: true, left: Math.max(0, FREE_GENERATIONS - (count ?? 0)) }, { headers: { "cache-control": "no-store" } });
}
