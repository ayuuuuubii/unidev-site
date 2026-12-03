"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Gives a customer a product by hand. The customer is found by email; the entitlement is written as the admin. */
export async function grantAccess(form: FormData) {
  const { supabase } = await requireAdmin();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const productId = String(form.get("product_id") ?? "");
  const { data } = await supabaseAdmin().auth.admin.listUsers({ perPage: 1000 });
  const user = data?.users.find((u) => u.email?.toLowerCase() === email);
  if (!user) redirect("/admin/orders?error=" + encodeURIComponent("No account with this email. Ask the customer to create one first."));
  const { error } = await supabase.from("entitlements").upsert({ user_id: user!.id, product_id: productId, status: "active" }, { onConflict: "user_id,product_id" });
  if (error) redirect("/admin/orders?error=" + encodeURIComponent(error.message));
  redirect("/admin/orders?ok=" + encodeURIComponent(`Done. ${email} can now download it from their account.`));
}
