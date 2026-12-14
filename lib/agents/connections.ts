import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { AgentId } from "@/components/market/AgentIcons";

/**
 * Remembers which AI agents a customer connected to uniDev, from the name each agent gives in the MCP handshake
 * (clientInfo), so the account shows "Claude connected" and the next step instead of more setup.
 */

/** The agent behind an MCP client name ("claude-ai", "codex-mcp-client", "Visual Studio Code"…), or null. */
export function agentOf(client: string): AgentId | null {
  const c = client.toLowerCase();
  if (c.includes("claude") || c.includes("anthropic")) return "claude";
  if (c.includes("codex") || c.includes("openai")) return "codex";
  if (c.includes("opencode")) return "opencode";
  if (c.includes("cursor")) return "cursor";
  if (c.includes("gemini")) return "gemini";
  if (c.includes("visual studio code") || c.includes("vscode") || c.includes("copilot")) return "copilot";
  return null;
}

export async function rememberClient(userId: string, info: unknown) {
  const i = (info ?? {}) as { name?: unknown; version?: unknown };
  const client = typeof i.name === "string" && i.name.trim() ? i.name.trim().slice(0, 80) : "unknown";
  const version = typeof i.version === "string" ? i.version.slice(0, 40) : null;
  await supabaseAdmin()
    .from("agent_connections")
    .upsert({ user_id: userId, client, client_version: version, last_seen: new Date().toISOString() }, { onConflict: "user_id,client" });
}

// Tool calls carry no client name (the server is stateless): mark the customer's most recently seen agent, at most
// once every 5 minutes per customer so busy agents don't write on every call.
const marked = new Map<string, number>();
export async function markToolUse(userId: string) {
  const now = Date.now();
  if (now - (marked.get(userId) ?? 0) < 5 * 60_000) return;
  marked.set(userId, now);
  if (marked.size > 5000) marked.clear();
  const db = supabaseAdmin();
  const { data } = await db.from("agent_connections").select("client").eq("user_id", userId).order("last_seen", { ascending: false }).limit(1).maybeSingle();
  if (data) await db.from("agent_connections").update({ last_tool_at: new Date(now).toISOString() }).eq("user_id", userId).eq("client", data.client);
}
