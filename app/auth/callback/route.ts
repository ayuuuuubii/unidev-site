import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

// Lands here from the confirmation and password-reset emails, and back from Google sign-in. Supports both the PKCE code and the token hash links.
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const next = safeNext(url.searchParams.get("next"));
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const supabase = await supabaseServer();

  let ok = false;
  if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;

  // Google (or another provider) sent the visitor back with an error, e.g. they pressed Cancel.
  if (!ok && !code && !tokenHash && url.searchParams.get("error")) return NextResponse.redirect(new URL(`/login?error=google&next=${encodeURIComponent(next)}`, url.origin));
  const dest = new URL(ok ? (type === "recovery" ? "/reset-password" : next) : "/login?error=link", url.origin);
  return NextResponse.redirect(dest);
}
