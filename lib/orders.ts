import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { esc, sendEmail } from "@/lib/email";
import { money } from "@/lib/format";
import { siteUrl } from "@/lib/polar";

/** Sends the purchase email for an order: what was bought and where to download it. Needs the secret key. */
export async function sendPurchaseEmail(orderId: string): Promise<boolean> {
  const db = supabaseAdmin();
  const { data: order } = await db
    .from("orders")
    .select("id,number,user_id,status,total_cents,currency,order_items(title,price_cents)")
    .eq("id", orderId)
    .single();
  if (!order || !["paid", "free"].includes(order.status)) return false;
  const { data: u } = await db.auth.admin.getUserById(order.user_id);
  const email = u.user?.email;
  if (!email) return false;
  const items = (order.order_items ?? []) as { title: string; price_cents: number }[];
  const rows = items
    .map((i) => `<tr><td style="padding:8px 0">${esc(i.title)}</td><td style="padding:8px 0;text-align:right">${money(i.price_cents, order.currency)}</td></tr>`)
    .join("");
  const site = siteUrl();
  const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto;color:#0e0e12">
  <h1 style="font-size:24px">Your files are ready</h1>
  <p>Thanks for your order #${order.number}. Everything below is in your account and you can download it again at any time.</p>
  <table style="width:100%;border-collapse:collapse;border-top:1px solid #e6e6df;border-bottom:1px solid #e6e6df">${rows}
  <tr><td style="padding:8px 0;font-weight:700">Total</td><td style="padding:8px 0;text-align:right;font-weight:700">${money(order.total_cents, order.currency)}</td></tr></table>
  <p style="margin:24px 0"><a href="${site}/account/downloads" style="background:#c8f169;color:#0e0e12;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700">Go to my downloads</a></p>
  <p style="color:#5b5b66;font-size:14px">Your invoice is in <a href="${site}/account/invoices">your account</a>. Problem with a file? Open a ticket in the <a href="${site}/account/support">support center</a>.</p>
</div>`;
  return sendEmail(email, `Your unidev.online order #${order.number}`, html);
}
