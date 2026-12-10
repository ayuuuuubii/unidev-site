import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { zipLink } from "@/lib/files";
import { siteUrl } from "@/lib/polar";
import { openZip, readEntry } from "@/lib/zip";

/*
 * The uniDev MCP server's tools. A customer connects their own Claude (claude.ai, Desktop, mobile or Claude Code)
 * to https://www.unidev.online/api/mcp and signs in with their uniDev account (OAuth through Supabase Auth). Every
 * tool acts as that customer, with row level security on: Claude only ever sees the designs they own, read-only.
 */

export const SUPABASE_AUTH = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1`;
export const mcpUrl = () => `${siteUrl()}/api/mcp`;
export const resourceMetadataUrl = () => `${siteUrl()}/.well-known/oauth-protected-resource/api/mcp`;

export function protectedResource() {
  return {
    resource: mcpUrl(),
    authorization_servers: [SUPABASE_AUTH],
    bearer_methods_supported: ["header"],
    scopes_supported: ["openid", "email", "profile"],
    resource_name: "uniDev — your studio apps and designs",
    resource_documentation: `${siteUrl()}/account/claude`,
  };
}

/** The customer behind a bearer token, verified with Supabase Auth, and a client that acts as them. */
export async function userFromToken(token: string) {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return null;
  return { user: data.user, db };
}

// A small per-instance limit, so one connection can't hammer the server: 60 tool calls a minute per customer.
const hits = new Map<string, number[]>();
export function rateLimited(userId: string, max = 60) {
  const now = Date.now();
  const list = (hits.get(userId) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(userId, list);
  return list.length > max;
}

const TEXT = /\.(html?|css|scss|js|mjs|cjs|jsx|ts|tsx|json|md|mdx|txt|svg|xml|yml|yaml|toml|env\.example|gitignore|license)$/i;
const IMAGE: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" };
const MAX_TEXT = 200_000;
const MAX_IMAGE = 1_500_000;

export const TOOLS = [
  {
    name: "list_my_designs",
    title: "List my designs",
    description: "Lists every design the signed-in customer owns on uniDev (mobile app designs, website templates, dashboards), with its slug, kind, version and formats. Call this first, then use a slug with the other tools.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_design",
    title: "Get a design",
    description: "Details of one owned design: description, what it includes, compatibility, live demo link, and the full list of files in its package with their sizes. Use the file paths with read_file.",
    inputSchema: { type: "object", properties: { slug: { type: "string", description: "The design's slug, from list_my_designs." } }, required: ["slug"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "read_file",
    title: "Read a file from a design",
    description: "Reads one file from an owned design's package: source code and text files come back as text, images (PNG, JPG, WebP, GIF) as images. Use it to study the design's HTML, CSS, JavaScript and screens before adapting them to the customer's own content and data.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "The design's slug." },
        path: { type: "string", description: "The file's path inside the package, exactly as get_design lists it." },
      },
      required: ["slug", "path"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_download_link",
    title: "Get a download link",
    description: "A link to download an owned design's complete ZIP package. The link works for 10 minutes. Useful in Claude Code to fetch and unzip the whole project into the working folder.",
    inputSchema: { type: "object", properties: { slug: { type: "string", description: "The design's slug." } }, required: ["slug"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
] as const;

type Content = { type: "text"; text: string } | { type: "image"; data: string; mimeType: string };
export type ToolResult = { content: Content[]; isError?: boolean; structuredContent?: Record<string, unknown> };

const text = (t: string): ToolResult => ({ content: [{ type: "text", text: t }] });
const fail = (t: string): ToolResult => ({ content: [{ type: "text", text: t }], isError: true });
const json = (v: Record<string, unknown>): ToolResult => ({ content: [{ type: "text", text: JSON.stringify(v, null, 2) }], structuredContent: v });

type Product = {
  id: string; slug: string; title: string; tagline: string | null; description: string | null; kind: string; category_slug: string;
  version: string; formats: string[]; demo_url: string | null; includes: string[] | null; compatibility: string[] | null; requirements: string[] | null;
};

/** The owned, active design with this slug, or null. Row level security limits entitlements to the customer's own. */
async function ownedDesign(db: SupabaseClient, slug: string) {
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const { data } = await db
    .from("entitlements")
    .select("status,granted_at,product:products!inner(id,slug,title,tagline,description,kind,category_slug,version,formats,demo_url,includes,compatibility,requirements)")
    .eq("status", "active")
    .eq("product.slug", slug)
    .limit(1)
    .maybeSingle();
  return (data?.product as unknown as Product) ?? null;
}

async function zipKey(productId: string) {
  // product_files has no customer policy: read it with the secret key, only after ownership is confirmed.
  const { data } = await supabaseAdmin().from("product_files").select("zip_storage_key").eq("product_id", productId).maybeSingle();
  return (data?.zip_storage_key as string | null) ?? null;
}

export async function callTool(db: SupabaseClient, name: string, args: Record<string, unknown>): Promise<ToolResult> {
  switch (name) {
    case "list_my_designs": {
      const { data, error } = await db
        .from("entitlements")
        .select("granted_at,product:products(slug,title,tagline,kind,category_slug,version,formats,demo_url)")
        .eq("status", "active")
        .order("granted_at", { ascending: false });
      if (error) return fail("Could not load your designs. Try again in a moment.");
      const designs = (data ?? []).filter((r) => r.product).map((r) => ({ ...(r.product as unknown as Record<string, unknown>), owned_since: r.granted_at }));
      if (designs.length === 0) return json({ designs: [], note: `You don't own any designs yet. Browse ${siteUrl()}/templates — free ones count too.` });
      return json({ designs });
    }

    case "get_design": {
      const p = await ownedDesign(db, String(args.slug ?? ""));
      if (!p) return fail(`You don't own a design called "${args.slug}". Call list_my_designs to see the slugs you own.`);
      const key = await zipKey(p.id);
      let files: { path: string; size: number }[] = [];
      if (key) {
        try { files = (await openZip(key)).entries.map((e) => ({ path: e.path, size: e.size })); } catch { /* listed as unavailable below */ }
      }
      const { id: _id, ...design } = p;
      return json({ ...design, files, ...(files.length ? {} : { note: "The file list is not available for this design right now. Use get_download_link instead." }) });
    }

    case "read_file": {
      const p = await ownedDesign(db, String(args.slug ?? ""));
      if (!p) return fail(`You don't own a design called "${args.slug}".`);
      const key = await zipKey(p.id);
      if (!key) return fail("This design's files are being prepared. Use get_download_link later, or open a support ticket.");
      const path = String(args.path ?? "");
      const zip = await openZip(key);
      const entry = zip.entries.find((e) => e.path === path);
      if (!entry) return fail(`No file "${path}" in ${p.slug}. Call get_design to see the file list.`);
      const ext = path.split(".").pop()?.toLowerCase() ?? "";
      if (IMAGE[ext]) {
        if (entry.size > MAX_IMAGE) return fail(`${path} is ${Math.round(entry.size / 1024)} KB, too large to send. Use get_download_link for the full package.`);
        return { content: [{ type: "image", data: readEntry(zip, entry).toString("base64"), mimeType: IMAGE[ext] }] };
      }
      if (!TEXT.test(path) && !/^[^.]+$/.test(path.split("/").pop() ?? "")) {
        return fail(`${path} is a binary file (${ext}). Use get_download_link for the full package.`);
      }
      const body = readEntry(zip, entry).toString("utf8");
      return text(body.length > MAX_TEXT ? `${body.slice(0, MAX_TEXT)}\n\n[… cut at ${MAX_TEXT} characters of ${body.length}. Use get_download_link for the whole file.]` : body);
    }

    case "get_download_link": {
      const p = await ownedDesign(db, String(args.slug ?? ""));
      if (!p) return fail(`You don't own a design called "${args.slug}".`);
      // claim_download checks ownership again and logs the download, like the Download button on the site.
      const { data, error } = await db.rpc("claim_download", { p_product: p.id, p_kind: "zip" });
      const file = Array.isArray(data) ? data[0] : data;
      if (error || !file?.zip_storage_key) return fail("This design's package is not available right now. Please open a support ticket.");
      return json({ slug: p.slug, version: p.version, url: new URL(await zipLink(file.zip_storage_key), siteUrl()).toString(), expires_in_minutes: 10 });
    }

    default:
      return fail(`Unknown tool: ${name}`);
  }
}
