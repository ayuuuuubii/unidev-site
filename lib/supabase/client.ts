"use client";

import { createBrowserClient } from "@supabase/ssr";

/** Supabase in the browser: signs the customer in and reads their own rows (row level security applies). */
export function supabaseBrowser() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}
