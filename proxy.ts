import { curatedBySlug } from "@/lib/library/curated";
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

// Library pages stream with cacheComponents, so a missing item can only get a real 404 here, before rendering.
// Answers are remembered briefly per server instance to keep this to one cheap query per path.
const LIB_STATIC = new Set(["mobile", "search", "icons", "fonts", "colors", "favorites", "licenses", "collections"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const seen = new Map<string, { ok: boolean; at: number }>();
async function libraryPathExists(path: string): Promise<boolean> {
  let parts: string[];
  try { parts = path.split("/").filter(Boolean).slice(1).map((p) => decodeURIComponent(p)); } catch { return false; }
  let args: { p_kind: string; p_a: string; p_b?: string };
  if (parts.length === 0) return true;
  if (parts[0] === "r") {
    if (parts.length !== 2) return false;
    args = { p_kind: "resource", p_a: parts[1]! };
  } else if (parts[0] === "collections" && parts.length === 2) {
    // A curated collection, or a private one (its page checks the owner and answers 404 itself).
    return Boolean(curatedBySlug(parts[1]!)) || UUID.test(parts[1]!);
  } else if (LIB_STATIC.has(parts[0]!)) return parts.length === 1;
  else if (parts.length === 1) args = { p_kind: "category", p_a: parts[0]! };
  else if (parts.length === 2) args = { p_kind: "sub", p_a: parts[0]!, p_b: parts[1]! };
  else return false;
  if (args.p_a.length > 200 || (args.p_b?.length ?? 0) > 200) return false;
  const key = JSON.stringify(args);
  const hit = seen.get(key);
  if (hit && Date.now() - hit.at < 5 * 60_000) return hit.ok;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return true;
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.rpc("library_path_exists", args);
  if (error) return true; // never hide a page because the check itself failed
  if (seen.size > 5000) seen.clear();
  seen.set(key, { ok: Boolean(data), at: Date.now() });
  return Boolean(data);
}

// Keeps the Supabase session cookie fresh and sends signed-out visitors from /account and /checkout to sign in.
// This is an early, optimistic check: every account page and API route checks the user again on the server.
export async function proxy(request: NextRequest) {
  // The Live edit backend only exists while developing; production answers a plain 404 before the route loads.
  if (request.nextUrl.pathname.startsWith("/api/dev-edit")) {
    if (process.env.NODE_ENV !== "development") return new NextResponse("Not found", { status: 404 });
    return NextResponse.next();
  }
  if (request.nextUrl.pathname.startsWith("/library")) {
    if (await libraryPathExists(request.nextUrl.pathname)) return NextResponse.next();
    return NextResponse.rewrite(new URL("/_library-not-found", request.url), { status: 404 });
  }
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  if (!data.user && (path.startsWith("/account") || path.startsWith("/checkout") || path.startsWith("/oauth") || path.startsWith("/admin"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/api/dev-edit", "/account/:path*", "/admin/:path*", "/admin", "/oauth/:path*", "/login", "/register", "/forgot-password", "/reset-password", "/checkout/:path*", "/cart", "/auth/:path*", "/library/:path+"],
};
