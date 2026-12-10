import { revalidateTag } from "next/cache";
import { runGroup } from "@/lib/library/run";

/**
 * GET /api/library/sync?source=all|components|icons|fonts|colors|resources|<source id>[&force=1]
 * Runs the library importers. Allowed with "Authorization: Bearer $CRON_SECRET" (Vercel Cron sends it),
 * or from localhost while developing. Sources run one after another; the answer lists each result.
 */
export const maxDuration = 300;

function allowed(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") === `Bearer ${secret}`) return true;
  if (process.env.NODE_ENV !== "development") return false;
  const host = new URL(req.url).hostname;
  return host === "localhost" || host === "127.0.0.1";
}

export async function GET(req: Request) {
  if (!allowed(req)) return Response.json({ error: "Not allowed." }, { status: 401 });
  const url = new URL(req.url);
  const source = url.searchParams.get("source") ?? "all";
  if (!/^[a-z0-9-]{2,40}$/.test(source)) return Response.json({ error: "Bad source." }, { status: 400 });
  try {
    const results = await runGroup(source, url.searchParams.get("force") === "1");
    if (results.some((r) => r.counts && (r.counts.inserted || r.counts.updated || r.counts.removed))) revalidateTag("library", "max");
    return Response.json({ source, results }, { status: results.some((r) => r.status === "failed") ? 207 : 200 });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}
