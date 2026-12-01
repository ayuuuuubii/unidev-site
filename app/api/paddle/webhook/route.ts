import { checkPaddleIp, verifyPaddleSignature } from "@/lib/paddle-webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Receives Paddle notifications. Every request must (1) come from a Paddle IP and (2) carry a valid
// signature made with one of our endpoint secrets. Provisioning/fulfilment belongs here, never in the
// browser redirect. For now a completed order emails the owner so nothing is missed.

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type TransactionData = {
  id?: string;
  customer_id?: string;
  currency_code?: string;
  origin?: string;
  details?: {
    totals?: { total?: string };
    line_items?: { product?: { name?: string }; quantity?: number }[];
  };
};

async function notifyOwner(tx: TransactionData, live: boolean) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!key || !to) return;
  const items = (tx.details?.line_items ?? []).map((l) => `${l.quantity ?? 1} × ${l.product?.name ?? "item"}`).join(", ") || "(no items)";
  const total = tx.details?.totals?.total ? `${(Number(tx.details.totals.total) / 100).toFixed(2)} ${tx.currency_code ?? ""}` : "(unknown)";
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL || "uniDev orders <onboarding@resend.dev>",
      to: [to],
      subject: `${live ? "New order" : "Test order"}: ${items}`,
      html: `<h2>${live ? "New order" : "Test order (sandbox)"}</h2>
<p><b>Items:</b> ${esc(items)}<br><b>Total:</b> ${esc(total)}<br>
<b>Transaction:</b> ${esc(tx.id ?? "")}<br><b>Customer:</b> ${esc(tx.customer_id ?? "")}</p>
<p>Find the buyer's email in your Paddle dashboard, then send the files or start setup.</p>`,
    }),
  }).catch((err) => console.error("[paddle-webhook] owner email failed", err));
}

export async function POST(request: Request) {
  const secrets = [process.env.PADDLE_WEBHOOK_SECRET, process.env.PADDLE_WEBHOOK_SECRET_LIVE].filter((s): s is string => !!s);
  if (secrets.length === 0) {
    console.error("[paddle-webhook] no webhook secret configured");
    return new Response("Not configured", { status: 503 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip");
  const ipResult = await checkPaddleIp(ip);
  if (ipResult === "denied") return new Response("Forbidden", { status: 403 });

  const rawBody = await request.text();
  const matched = verifyPaddleSignature(rawBody, request.headers.get("paddle-signature"), secrets);
  if (!matched) return new Response("Invalid signature", { status: 401 });
  const live = !!process.env.PADDLE_WEBHOOK_SECRET_LIVE && matched === process.env.PADDLE_WEBHOOK_SECRET_LIVE;

  let event: { event_type?: string; notification_id?: string; data?: TransactionData };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  if (event.event_type === "transaction.completed" && event.data) {
    await notifyOwner(event.data, live);
  }

  return Response.json({ received: true });
}
