import { currentUser } from "@/lib/supabase/server";
import { freeLeft } from "@/lib/studio/store";
import { isPro } from "@/lib/pro";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** GET /api/studio/me: whether the customer is signed in, and how many free generations they have left (999 for uniDev Pro). */
export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ signedIn: false, left: 0 }, { headers: { "cache-control": "no-store" } });
  // Pro members are not limited; the studio reads a large number as "no limit".
  const [pro, admin] = await Promise.all([isPro(user.id), supabaseAdmin().from("admins").select("user_id").eq("user_id", user.id).maybeSingle().then((r) => !!r.data)]);
  const left = pro || admin ? 999 : (await freeLeft(user.id)) ?? 0;
  // site: website -> app is open to this account (Pro, or an admin testing it).
  return Response.json({ signedIn: true, left, pro, site: pro || admin }, { headers: { "cache-control": "no-store" } });
}
