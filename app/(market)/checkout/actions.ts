"use server";

import { currentUser, supabaseServer } from "@/lib/supabase/server";
import type { models } from "@polar-sh/sdk/2026-10";
import { polar, polarConfigured, siteUrl } from "@/lib/polar";
import { sendPurchaseEmail } from "@/lib/orders";
import { hasAdmin } from "@/lib/supabase/admin";

export type CheckoutResult = { ok: true; redirect: string } | { ok: false; error: string };

const COUNTRY = /^[A-Z]{2}$/;
const clean = (v: FormDataEntryValue | null, max = 200) => String(v ?? "").trim().slice(0, max);

/**
 * Starts checkout for the signed-in customer. The database prices the cart and leaves out products already owned;
 * a free cart is granted straight away, a paid one goes to a Polar checkout. Payment is only ever confirmed by the
 * Polar webhook.
 */
export async function startCheckout(_: CheckoutResult | null, form: FormData): Promise<CheckoutResult> {
  const user = await currentUser();
  if (!user) return { ok: false, error: "Sign in to check out." };

  let slugs: string[] = [];
  try {
    const raw = JSON.parse(String(form.get("slugs") ?? "[]"));
    slugs = Array.isArray(raw) ? raw.filter((s): s is string => typeof s === "string").slice(0, 50) : [];
  } catch {}
  if (slugs.length === 0) return { ok: false, error: "Your cart is empty." };

  const billing = {
    name: clean(form.get("name"), 120),
    company: clean(form.get("company"), 120),
    country: clean(form.get("country"), 2).toUpperCase(),
    address: clean(form.get("address"), 240),
    vat_id: clean(form.get("vat_id"), 40),
  };
  if (billing.name.length < 2) return { ok: false, error: "Enter your full name." };
  if (!COUNTRY.test(billing.country)) return { ok: false, error: "Choose your country." };
  if (form.get("terms") !== "on") return { ok: false, error: "Accept the terms and license to continue." };

  const supabase = await supabaseServer();
  await supabase.from("profiles").update({ full_name: billing.name, company: billing.company || null, country: billing.country, address: billing.address || null, vat_id: billing.vat_id || null }).eq("id", user.id);

  const { data, error } = await supabase.rpc("create_order", { p_slugs: slugs, p_billing: billing });
  const order = Array.isArray(data) ? data[0] : data;
  if (error || !order) {
    if (error?.message.includes("nothing to buy")) return { ok: false, error: "You already own everything in your cart. Find it in My Downloads." };
    console.error("create_order failed", error);
    return { ok: false, error: "We could not create your order. Please try again." };
  }

  if (order.status === "free") {
    // Paid orders get their email from the Polar webhook; a free order is granted here, so send it here.
    if (hasAdmin()) await sendPurchaseEmail(order.order_id).catch((e) => console.error("Free order email failed", e));
    return { ok: true, redirect: `/checkout/success?order=${order.order_id}` };
  }

  if (!polarConfigured()) {
    console.error("Checkout is not configured: POLAR_ACCESS_TOKEN or POLAR_ORDER_PRODUCT_ID is missing");
    return { ok: false, error: "Payments are being set up. Please try again later or contact support." };
  }

  try {
    const productId = process.env.POLAR_ORDER_PRODUCT_ID!;
    const checkout = await polar().checkouts.create({
      products: [productId],
      prices: { [productId]: [{ amount_type: "fixed", price_amount: order.total_cents, price_currency: "usd" }] },
      metadata: { order_id: order.order_id, order_number: String(order.order_number) },
      external_customer_id: user.id,
      customer_email: user.email,
      customer_name: billing.name,
      customer_billing_address: { country: billing.country as models.CountryAlpha2Input },
      ...(billing.vat_id ? { customer_tax_id: billing.vat_id } : {}),
      allow_discount_codes: false,
      success_url: `${siteUrl()}/checkout/success?order=${order.order_id}&checkout_id={CHECKOUT_ID}`,
      return_url: `${siteUrl()}/cart`,
    });
    await supabase.rpc("set_order_checkout", { p_order: order.order_id, p_checkout: checkout.id });
    return { ok: true, redirect: checkout.url };
  } catch (e) {
    console.error("Polar checkout failed", e);
    return { ok: false, error: "The payment page could not be opened. Please try again in a moment." };
  }
}
