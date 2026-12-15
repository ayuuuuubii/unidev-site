import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import codeDoc from "./home-doc.json";
import { sanitizeDoc, type HomeDoc } from "./doc";

const anon = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

export const CODE_DOC = sanitizeDoc(codeDoc)!;

/**
 * Documents saved before the redesign hold the old sections. They are moved to the redesign's sections, keeping
 * the pricing and FAQ texts that were edited (the only old sections the redesigned page still showed).
 */
export function upgradeDoc(doc: HomeDoc): HomeDoc {
  if (doc.sections.some((s) => s.type === "uhero")) return doc;
  const keep = (type: string) => doc.sections.find((s) => s.type === type)?.props;
  return {
    ...CODE_DOC,
    sections: CODE_DOC.sections.map((s) => (s.type === "pricing" || s.type === "faq" ? { ...s, props: { ...(keep(s.type) ?? {}) } } : s)),
  };
}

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
  if (!published.sections.some((s) => s.type === "uhero")) return upgradeDoc(published);
  return Date.parse(published.updatedAt) > Date.parse(CODE_DOC.updatedAt) ? published : CODE_DOC;
}
