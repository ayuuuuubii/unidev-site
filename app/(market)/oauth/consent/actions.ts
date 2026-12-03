"use server";

import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

/** Approves or denies a connection request, then sends the customer back to the app that asked (Claude). */
export async function decide(form: FormData) {
  const id = String(form.get("id") ?? "");
  const approve = form.get("decision") === "approve";
  const supabase = await supabaseServer();
  const { data, error } = approve
    ? await supabase.auth.oauth.approveAuthorization(id, { skipBrowserRedirect: true })
    : await supabase.auth.oauth.denyAuthorization(id, { skipBrowserRedirect: true });
  if (error || !data?.redirect_url) redirect(`/oauth/consent?authorization_id=${encodeURIComponent(id)}`);
  redirect(data.redirect_url);
}
