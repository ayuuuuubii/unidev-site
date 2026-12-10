import { currentUser } from "@/lib/supabase/server";
import { freeLeft } from "@/lib/studio/store";

/** GET /api/studio/me: whether the customer is signed in, and how many free generations they have left. */
export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ signedIn: false, left: 0 }, { headers: { "cache-control": "no-store" } });
  const left = (await freeLeft(user.id)) ?? 0;
  return Response.json({ signedIn: true, left }, { headers: { "cache-control": "no-store" } });
}
