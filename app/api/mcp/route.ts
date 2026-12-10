import { callTool, mcpUrl, rateLimited, resourceMetadataUrl, TOOLS, userFromToken } from "@/lib/mcp";
import { callStudioTool, STUDIO_TOOLS } from "@/lib/studio/connector";
import { callLibraryTool, LIBRARY_TOOLS } from "@/lib/library/connector";

const ALL_TOOLS = [...STUDIO_TOOLS, ...LIBRARY_TOOLS, ...TOOLS];

/*
 * The uniDev MCP server (Streamable HTTP, stateless, JSON responses). Claude sends JSON-RPC here with the customer's
 * OAuth access token; without a valid token it gets a 401 that points to our protected-resource metadata, which in
 * turn names Supabase Auth as the authorization server, so Claude can sign the customer in by itself.
 */
export const maxDuration = 30;

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
const INSTRUCTIONS =
  "uniDev Studio designs mobile apps for iOS and Android. When the customer wants a new app designed, call generate_app " +
  "with their idea, follow the instructions it returns to write the plan and 6 screens yourself, then call save_app and " +
  "give the customer the studio link. list_my_apps lists their studio apps. Customers who bought designs before can also " +
  "read them: list_my_designs, then get_design for the file list, then read_file to study the code; when adapting one, " +
  "keep its structure and styling and replace the sample content with the customer's own brand, text and data. " +
  "For any design or front-end work, search_library finds real open-source components, sections, templates, dashboards and " +
  "mobile UI kits; get_library_resource returns the code with its license and the attribution to keep. search_icons, " +
  "search_fonts and search_colors return icons as SVG, fonts and named colors.";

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
      return reply(msg.id, { tools: ALL_TOOLS });
    case "tools/call": {
      const name = String(p.name ?? "");
      if (!ALL_TOOLS.some((t) => t.name === name)) return error(msg.id, -32602, `Unknown tool: ${name}`);
      if (rateLimited(session.user.id)) {
        return reply(msg.id, { content: [{ type: "text", text: "Too many requests. Wait a minute and try again." }], isError: true });
      }
      try {
        const args = (p.arguments as Record<string, unknown>) ?? {};
        const studio = STUDIO_TOOLS.some((t) => t.name === name);
        const library = LIBRARY_TOOLS.some((t) => t.name === name);
        return reply(msg.id, studio ? await callStudioTool(session.user.id, name, args) : library ? await callLibraryTool(name, args) : await callTool(session.db, name, args));
      } catch (e) {
        console.error("MCP tool failed", name, e);
        return reply(msg.id, { content: [{ type: "text", text: "Something went wrong. Try again, or open a support ticket." }], isError: true });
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
