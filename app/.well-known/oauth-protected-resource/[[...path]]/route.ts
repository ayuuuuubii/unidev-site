import { protectedResource } from "@/lib/mcp";

// OAuth protected-resource metadata (RFC 9728) for the MCP server: tells Claude which authorization server
// (Supabase Auth) issues tokens for https://www.unidev.online/api/mcp. Served at the root and at /api/mcp.
export function GET() {
  return Response.json(protectedResource(), {
    headers: { "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" },
  });
}
