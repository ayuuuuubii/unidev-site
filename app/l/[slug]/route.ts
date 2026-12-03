import { getPage } from "@/lib/site";

/*
 * Full pages designed outside the site, at /l/<slug>:
 *  - "external": a page published with Framer, Figma Sites or any site builder. We fetch it and serve it under
 *    unidev.online, with a <base> tag so its images, styles and scripts still load from the original host.
 *  - "html": HTML pasted in the admin (an export from Figma, Framer, a code generator, or hand-written).
 * Only admins can create these pages (database policies), so their HTML is trusted.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const page = await getPage((await ctx.params).slug);
  if (!page || page.kind === "blocks") return new Response("Not found", { status: 404 });

  const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600" };
  if (page.kind === "html") return new Response(page.html ?? "", { headers });

  const url = page.url ?? "";
  if (!/^https:\/\//i.test(url)) return new Response("This page has no valid address yet.", { status: 404 });
  const res = await fetch(url, { headers: { "User-Agent": "unidev.online page proxy" }, next: { revalidate: 60 } }).catch(() => null);
  if (!res?.ok) return new Response("This page is not available right now.", { status: 502 });
  const html = await res.text();
  const base = `<base href="${new URL(url).toString().replace(/"/g, "")}">`;
  const out = /<head[^>]*>/i.test(html) ? html.replace(/<head([^>]*)>/i, `<head$1>${base}`) : base + html;
  return new Response(out, { headers });
}
