import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Supabase with the secret key: bypasses row level security. Only for trusted server code (payment webhooks,
 * granting purchases, signing download links, invoices), always after checking who the customer is.
 */
export function supabaseAdmin() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY is not set");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const hasAdmin = () => Boolean(process.env.SUPABASE_SECRET_KEY);
