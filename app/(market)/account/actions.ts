"use server";

import { revalidatePath } from "next/cache";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { hasAdmin } from "@/lib/supabase/admin";
import { sendPurchaseEmail } from "@/lib/orders";
import { esc, sendEmail } from "@/lib/email";

export type FormState = { ok?: string; error?: string } | null;
const field = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);

/** Sends the purchase email for one of the customer's own orders again. */
export async function resendOrderEmail(_: FormState, f: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { error: "Sign in again." };
  const supabase = await supabaseServer();
  const { data: order } = await supabase.from("orders").select("id,status").eq("id", field(f, "order", 40)).maybeSingle();
  if (!order || !["paid", "free"].includes(order.status)) return { error: "We couldn't find that order." };
  if (!hasAdmin() || !(await sendPurchaseEmail(order.id))) return { error: "The email couldn't be sent right now. Your files are always on the My Downloads page." };
  return { ok: `Sent to ${user.email}. Check your spam folder if it doesn't arrive in a few minutes.` };
}

const CATEGORIES = ["missing_download", "zip_problem", "missing_files", "figma_access", "payment", "invoice", "other"];

export async function createTicket(_: FormState, f: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { error: "Sign in again." };
  const category = field(f, "category", 40);
  const description = field(f, "description", 4000);
  const product = field(f, "product", 40) || null;
  const order = field(f, "order", 40) || null;
  if (!CATEGORIES.includes(category)) return { error: "Choose what the problem is about." };
  if (description.length < 10) return { error: "Describe the problem in a sentence or two (10 characters or more)." };
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("support_tickets")
    .insert({ user_id: user.id, category, description, product_id: product, order_id: order, status: "open" })
    .select("number")
    .single();
  if (error || !data) return { error: "We couldn't open your ticket. Please email us instead." };
  const to = process.env.CONTACT_TO_EMAIL;
  if (to) {
    await sendEmail(to, `Support ticket #${data.number}: ${category.replace(/_/g, " ")}`,
      `<p><strong>From:</strong> ${esc(user.email ?? "")}</p><p><strong>Category:</strong> ${esc(category)}</p><p><strong>Order:</strong> ${esc(order ?? "-")} <strong>Product:</strong> ${esc(product ?? "-")}</p><p style="white-space:pre-wrap">${esc(description)}</p>`,
      user.email ?? undefined);
  }
  revalidatePath("/account/support");
  return { ok: `Ticket #${data.number} is open. We reply by email, usually within one business day.` };
}

export async function updateProfile(_: FormState, f: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { error: "Sign in again." };
  const name = field(f, "full_name", 120);
  if (name.length < 2) return { error: "Enter your name." };
  const country = field(f, "country", 2).toUpperCase();
  const supabase = await supabaseServer();
  const { error } = await supabase.from("profiles").update({
    full_name: name, company: field(f, "company", 120) || null, country: /^[A-Z]{2}$/.test(country) ? country : null,
    address: field(f, "address", 240) || null, vat_id: field(f, "vat_id", 40) || null,
  }).eq("id", user.id);
  if (error) return { error: "We couldn't save your details. Please try again." };
  await supabase.auth.updateUser({ data: { full_name: name } });
  revalidatePath("/account", "layout");
  return { ok: "Your details are saved. New invoices will use them." };
}

export async function changePassword(_: FormState, f: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user?.email) return { error: "Sign in again." };
  const current = String(f.get("current") ?? "");
  const next = String(f.get("password") ?? "");
  if (next.length < 8) return { error: "Use at least 8 characters for your new password." };
  const supabase = await supabaseServer();
  const check = await supabase.auth.signInWithPassword({ email: user.email, password: current });
  if (check.error) return { error: "Your current password is not right." };
  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) return { error: error.code === "same_password" ? "Choose a different password from your current one." : "We couldn't change your password." };
  return { ok: "Your password is changed." };
}
