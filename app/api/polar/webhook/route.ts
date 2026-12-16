import { webhooks } from "@polar-sh/sdk/2026-10";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendPurchaseEmail } from "@/lib/orders";
import { planOfProduct } from "@/lib/pro";

/*
 * Polar webhook: the only place an order becomes paid. The signature is checked against POLAR_WEBHOOK_SECRET, each
 * delivery is processed once (webhook_events), and the paid amount must cover the order before anything is granted.
 */

type PolarSubscription = {
  id: string;
  status: string;
  amount: number;
  currency: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  ends_at: string | null;
  modified_at: string | null;
  created_at: string;
  customer_id: string;
  product_id: string;
  metadata?: Record<string, unknown>;
  customer?: { external_id?: string | null };
};

const SUB_EVENTS = new Set([
  "subscription.created", "subscription.updated", "subscription.active", "subscription.canceled",
  "subscription.uncanceled", "subscription.revoked", "subscription.past_due",
]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PolarOrder = {
  id: string;
  status: string;
  paid?: boolean;
  subtotal_amount: number;
  discount_amount?: number;
  net_amount?: number;
  tax_amount: number;
  total_amount: number;
  refunded_amount?: number;
  currency: string;
  billing_name?: string | null;
  billing_address?: unknown;
  metadata?: Record<string, unknown>;
};

export async function POST(req: Request) {
  const secret = process.env.POLAR_WEBHOOK_SECRET;
  if (!secret) return new Response("Webhook secret not configured", { status: 500 });

  const body = await req.text();
  const headers = Object.fromEntries(["webhook-id", "webhook-timestamp", "webhook-signature"].map((h) => [h, req.headers.get(h) ?? ""]));
  let event: { type: string; data: unknown };
  try {
    event = (await webhooks.validateEvent(body, headers, secret)) as { type: string; data: unknown };
  } catch (e) {
    if (e instanceof webhooks.PolarWebhookUnknownTypeError) return new Response("Ignored", { status: 202 });
    return new Response("Invalid signature", { status: 403 });
  }

  const isSub = SUB_EVENTS.has(event.type);
  if (!isSub && event.type !== "order.paid" && event.type !== "order.refunded") return new Response("Ignored", { status: 202 });

  const db = supabaseAdmin();
  const deliveryId = headers["webhook-id"];
  const { error: dupe } = await db.from("webhook_events").insert({ id: deliveryId, type: event.type });
  if (dupe) {
    if (dupe.code === "23505") return new Response("Already processed", { status: 200 });
    return new Response("Database error", { status: 500 });
  }

  // On failure, forget the delivery so Polar's retry is processed again.
  const fail = async (msg: string, status = 500) => {
    await db.from("webhook_events").delete().eq("id", deliveryId);
    console.error("Polar webhook:", msg);
    return new Response(msg, { status });
  };

  if (isSub) {
    // uniDev Pro: keep our copy of the subscription in step with Polar. Older deliveries never overwrite newer ones.
    const sub = event.data as PolarSubscription;
    const plan = planOfProduct(sub.product_id);
    if (!plan) return new Response("Not a Pro subscription", { status: 202 });
    const userId = [sub.customer?.external_id, sub.metadata?.user_id].find((v): v is string => typeof v === "string" && UUID.test(v));
    if (!userId) return fail(`Subscription ${sub.id}: no uniDev user`, 400);
    const modified = sub.modified_at ?? sub.created_at;
    const { data: prev } = await db.from("pro_subscriptions").select("polar_modified_at").eq("id", sub.id).maybeSingle();
    if (prev?.polar_modified_at && new Date(prev.polar_modified_at) > new Date(modified)) return new Response("Stale", { status: 200 });
    const { error } = await db.from("pro_subscriptions").upsert({
      id: sub.id,
      user_id: userId,
      plan,
      status: sub.status,
      amount_cents: sub.amount,
      currency: sub.currency,
      current_period_end: sub.current_period_end,
      cancel_at_period_end: sub.cancel_at_period_end,
      ends_at: sub.ends_at,
      polar_customer_id: sub.customer_id,
      polar_modified_at: modified,
      updated_at: new Date().toISOString(),
    });
    if (error) return fail(error.message);
    return new Response("OK");
  }

  const po = event.data as PolarOrder;
  const orderId = typeof po.metadata?.order_id === "string" ? po.metadata.order_id : null;
  // Subscription renewals also send order.paid; those are handled by the subscription events above.
  if (!orderId) return new Response("Not a marketplace order", { status: 202 });

  const { data: order } = await db.from("orders").select("id,status,subtotal_cents,currency").eq("id", orderId).maybeSingle();
  if (!order) return fail(`Unknown order ${orderId}`, 404);

  if (event.type === "order.refunded") {
    if ((po.refunded_amount ?? 0) >= po.total_amount || po.status === "refunded") {
      const { error } = await db.rpc("refund_order", { p_order: orderId });
      if (error) return fail(error.message);
    }
    return new Response("OK");
  }

  const paidNet = po.subtotal_amount - (po.discount_amount ?? 0);
  if (po.paid === false || po.currency.toLowerCase() !== order.currency || paidNet < order.subtotal_cents) {
    return fail(`Order ${orderId}: paid amount does not match`, 400);
  }

  const { data: fresh, error } = await db.rpc("fulfil_order", {
    p_order: orderId,
    p_status: "paid",
    p_provider_order: po.id,
    p_subtotal: po.subtotal_amount,
    p_tax: po.tax_amount,
    p_total: po.total_amount,
    p_method: "card",
    p_billing: { name: po.billing_name ?? null, address: po.billing_address ?? null },
  });
  if (error) return fail(error.message);
  if (fresh) await sendPurchaseEmail(orderId);
  return new Response("OK");
}
