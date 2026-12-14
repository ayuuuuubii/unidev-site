import { after } from "next/server";
import { callTool, mcpUrl, rateLimited, resourceMetadataUrl, TOOLS, userFromToken } from "@/lib/mcp";
import { callStudioTool, STUDIO_TOOLS } from "@/lib/studio/connector";
import { callLibraryTool, LIBRARY_TOOLS } from "@/lib/library/connector";
import { markToolUse, rememberClient } from "@/lib/agents/connections";
import { callIntelTool, getIntelPrompt, intelPrompts, INTEL_TOOLS } from "@/lib/intel/connector";

const ALL_TOOLS = [...STUDIO_TOOLS, ...INTEL_TOOLS, ...LIBRARY_TOOLS, ...TOOLS];

/*
 * The uniDev MCP server (Streamable HTTP, stateless, JSON responses). Claude sends JSON-RPC here with the customer's
 * OAuth access token; without a valid token it gets a 401 that points to our protected-resource metadata, which in
 * turn names Supabase Auth as the authorization server, so Claude can sign the customer in by itself.
 */
export const maxDuration = 30;

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
const INSTRUCTIONS =
  "uniDev is a design workspace for mobile apps (iOS and Android). You are the customer's own agent: uniDev gives you its " +
  "method, its knowledge and its parts, and keeps the work in the customer's uniDev Studio. " +
  "1) Method: for a design task, get the matching Skill with get_skill (mobile-app-designer for a new app, mobile-ux-flow " +
  "for flows, design-system-architect for tokens and components, visual-quality-auditor to review, react-native-implementation " +
  "for code) and follow it. 2) Knowledge: search_knowledge for the rules the task needs, then read_knowledge for those records; " +
  "search only for what you need now. 3) Parts: library_kit for an app's design system, components and icons; search_library, " +
  "search_icons, search_fonts and search_colors for anything else; search_motion for React Native motion with its code. " +
  "4) Studio: generate_app then save_app creates a new app (tell the customer the token estimate generate_app gives before you " +
  "start); list_my_apps, open_app and update_app change an existing app, saved as a new version the customer sees in the studio. " +
  "Customers who bought designs before can read them with list_my_designs, get_design and read_file. Keep every credit comment " +
  "and licence the library returns.";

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
      await rememberClient(session.user.id, p.clientInfo).catch((e) => console.error("agent connection not saved", e));
      return reply(msg.id, {
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
        capabilities: { tools: { listChanged: false }, prompts: { listChanged: false } },
        serverInfo: { name: "unidev", title: "uniDev", version: "1.0.0", websiteUrl: mcpUrl().replace(/\/api\/mcp$/, "") },
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return reply(msg.id, {});
    case "tools/list":
      return reply(msg.id, { tools: ALL_TOOLS });
    case "prompts/list":
      return reply(msg.id, { prompts: await intelPrompts() });
    case "prompts/get": {
      const prompt = await getIntelPrompt(session.user.id, String(p.name ?? ""), (p.arguments as Record<string, unknown>) ?? {});
      return prompt ? reply(msg.id, prompt) : error(msg.id, -32602, `Unknown prompt: ${String(p.name ?? "")}`);
    }
    case "tools/call": {
      const name = String(p.name ?? "");
      if (!ALL_TOOLS.some((t) => t.name === name)) return error(msg.id, -32602, `Unknown tool: ${name}`);
      if (rateLimited(session.user.id)) {
        return reply(msg.id, { content: [{ type: "text", text: "Too many requests. Wait a minute and try again." }], isError: true });
      }
      after(() => markToolUse(session.user.id).catch(() => {}));
      try {
        const args = (p.arguments as Record<string, unknown>) ?? {};
        const studio = STUDIO_TOOLS.some((t) => t.name === name);
        const intel = INTEL_TOOLS.some((t) => t.name === name);
        const library = LIBRARY_TOOLS.some((t) => t.name === name);
        return reply(msg.id, studio ? await callStudioTool(session.user.id, name, args) : intel ? await callIntelTool(session.user.id, name, args) : library ? await callLibraryTool(name, args) : await callTool(session.db, name, args));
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
