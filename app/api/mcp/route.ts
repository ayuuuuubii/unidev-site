import { callTool, mcpUrl, rateLimited, resourceMetadataUrl, TOOLS, userFromToken } from "@/lib/mcp";

/*
 * The uniDev MCP server (Streamable HTTP, stateless, JSON responses). Claude sends JSON-RPC here with the customer's
 * OAuth access token; without a valid token it gets a 401 that points to our protected-resource metadata, which in
 * turn names Supabase Auth as the authorization server, so Claude can sign the customer in by itself.
 */
export const maxDuration = 30;

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
const INSTRUCTIONS =
  "uniDev sells complete app designs, website templates and dashboards built in real code (HTML, CSS, JavaScript) " +
  "with Figma files. These tools give read-only access to the designs this customer bought. Start with list_my_designs, " +
  "then get_design for the file list, then read_file to study the code. When the customer asks you to adapt a design, " +
  "keep its structure and styling and replace the sample content with the customer's own brand, text and data.";

type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };
const reply = (id: Rpc["id"], result: unknown) => ({ jsonrpc: "2.0", id: id ?? null, result });
const error = (id: Rpc["id"], code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

function unauthorized(message: string) {
  return Response.json(error(null, -32001, message), {
    status: 401,
    headers: { "WWW-Authenticate": `Bearer resource_metadata="${resourceMetadataUrl()}", error="invalid_token"` },
  });
}

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return unauthorized("Sign in with your uniDev account to use these tools.");
  const session = await userFromToken(token);
  if (!session) return unauthorized("Your uniDev sign-in has expired. Connect again.");

  let body: Rpc | Rpc[];
  try { body = await req.json(); } catch { return Response.json(error(null, -32700, "Parse error"), { status: 400 }); }
  const batch = Array.isArray(body) ? body : [body];

  const out = [];
  for (const msg of batch) {
    if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") { out.push(error(msg?.id, -32600, "Invalid request")); continue; }
    if (msg.id === undefined) continue; // notifications (notifications/initialized and friends) need no answer
    out.push(await handle(msg, session));
  }
  if (out.length === 0) return new Response(null, { status: 202 });
  return Response.json(Array.isArray(body) ? out : out[0], { headers: { "Cache-Control": "no-store" } });
}

async function handle(msg: Rpc, session: NonNullable<Awaited<ReturnType<typeof userFromToken>>>) {
  const p = msg.params ?? {};
  switch (msg.method) {
    case "initialize": {
      const asked = String(p.protocolVersion ?? "");
      return reply(msg.id, {
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "unidev", title: "uniDev", version: "1.0.0", websiteUrl: mcpUrl().replace(/\/api\/mcp$/, "") },
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return reply(msg.id, {});
    case "tools/list":
      return reply(msg.id, { tools: TOOLS });
    case "tools/call": {
      const name = String(p.name ?? "");
      if (!TOOLS.some((t) => t.name === name)) return error(msg.id, -32602, `Unknown tool: ${name}`);
      if (rateLimited(session.user.id)) {
        return reply(msg.id, { content: [{ type: "text", text: "Too many requests. Wait a minute and try again." }], isError: true });
      }
      try {
        return reply(msg.id, await callTool(session.db, name, (p.arguments as Record<string, unknown>) ?? {}));
      } catch (e) {
        console.error("MCP tool failed", name, e);
        return reply(msg.id, { content: [{ type: "text", text: "Something went wrong reading this design. Try again, or open a support ticket." }], isError: true });
      }
    }
    default:
      return error(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}

// Stateless server: no server-to-client stream and no sessions to end.
export function GET() {
  return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
}
export const DELETE = GET;
