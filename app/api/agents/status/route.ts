import { supabaseServer } from "@/lib/supabase/server";
import { agentOf } from "@/lib/agents/connections";

/** GET /api/agents/status: the AI agents connected to the signed-in customer's uniDev account (their own rows only, via RLS). */
export async function GET() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ signedIn: false, agents: [] }, { headers: { "cache-control": "private, no-store" } });
  const { data } = await supabase.from("agent_connections").select("client, first_seen, last_seen, last_tool_at").order("last_seen", { ascending: false });
  const agents = (data ?? []).map((r) => ({ agent: agentOf(r.client), client: r.client, connectedAt: r.first_seen, lastUsed: r.last_tool_at ?? r.last_seen }));
  return Response.json({ signedIn: true, agents }, { headers: { "cache-control": "private, no-store" } });
}
