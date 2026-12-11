import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import codeDoc from "./home-doc.json";
import { sanitizeDoc, type HomeDoc } from "./doc";

const anon = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

export const CODE_DOC = sanitizeDoc(codeDoc)!;

/** The home document the site shows: the one published from the editor, or the one in the code, whichever is newer. */
export async function getHomeDoc(): Promise<HomeDoc> {
  "use cache";
  // Long-lived so the page is prerendered (a "minutes" cache counts as dynamic and blocked the whole page);
  // publishing from the editor calls updateTag("home-doc"), so changes still show at once.
  cacheLife("hours");
  cacheTag("home-doc");
  const { data } = await anon().from("site_docs").select("doc,published_at").eq("slug", "home").maybeSingle();
  const published = data ? sanitizeDoc(data.doc) : null;
  if (!published) return CODE_DOC;
  return Date.parse(published.updatedAt) > Date.parse(CODE_DOC.updatedAt) ? published : CODE_DOC;
}
