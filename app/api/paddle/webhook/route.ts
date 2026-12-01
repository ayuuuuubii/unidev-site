import { checkPaddleIp, verifyPaddleSignature } from "@/lib/paddle-webhook";
import { FILE_LABEL, filesForPrices, signedDownloadUrl } from "@/lib/delivery";
import { LEGAL } from "@/lib/legal";

// Receives Paddle notifications. Every request must (1) come from a Paddle IP and (2) carry a valid
// signature made with one of our endpoint secrets. Fulfilment happens here, never in the browser redirect:
// when an order completes we look up the buyer's email, build signed download links for the purchased
// ZIPs and email them. The owner always gets a copy, so an order is never missed.

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type LineItem = { price_id?: string; product?: { name?: string }; quantity?: number };
type TransactionData = {
  id?: string;
  customer_id?: string;
  currency_code?: string;
  details?: { totals?: { total?: string }; line_items?: LineItem[] };
};

async function sendEmail(args: { to: string; subject: string; html: string; from?: string; replyTo?: string; idempotencyKey?: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, reason: "RESEND_API_KEY is not set" };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(args.idempotencyKey ? { "Idempotency-Key": args.idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from: args.from || "uniDev orders <onboarding@resend.dev>",
      to: [args.to],
      subject: args.subject,
      html: args.html,
      ...(args.replyTo ? { reply_to: args.replyTo } : {}),
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error("[paddle-webhook] email failed", res.status, text);
    return { ok: false, reason: `Resend ${res.status}` };
  }
  return { ok: true as const };
}

async function fetchBuyerEmail(customerId: string | undefined, live: boolean): Promise<string | null> {
  const apiKey = live ? process.env.PADDLE_API_KEY_LIVE : process.env.PADDLE_API_KEY;
  if (!customerId || !apiKey) return null;
  try {
    const res = await fetch(`${live ? "https://api.paddle.com" : "https://sandbox-api.paddle.com"}/customers/${customerId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: { email?: string } };
    return json.data?.email ?? null;
  } catch {
    return null;
  }
}

async function fulfil(tx: TransactionData, live: boolean) {
  const owner = process.env.CONTACT_TO_EMAIL;
  const items = tx.details?.line_items ?? [];
  const itemText = items.map((l) => `${l.quantity ?? 1} × ${l.product?.name ?? "item"}`).join(", ") || "(no items)";
  const total = tx.details?.totals?.total ? `${(Number(tx.details.totals.total) / 100).toFixed(2)} ${tx.currency_code ?? ""}` : "(unknown)";

  const { files, unmatched } = filesForPrices(items.map((l) => l.price_id).filter((x): x is string => !!x));
  const secret = process.env.DOWNLOAD_SECRET;
  const links = secret ? files.map((f) => ({ label: FILE_LABEL[f], url: signedDownloadUrl(LEGAL.site, f, secret) })) : [];
  const buyerEmail = await fetchBuyerEmail(tx.customer_id, live);

  // Deliver to the buyer once a sending domain is verified (DELIVERY_FROM_EMAIL). Until then the owner forwards the links.
  const deliveryFrom = process.env.DELIVERY_FROM_EMAIL;
  let delivered = false;
  if (buyerEmail && deliveryFrom && links.length > 0) {
    const r = await sendEmail({
      to: buyerEmail,
      from: deliveryFrom,
      replyTo: LEGAL.email,
      idempotencyKey: `delivery-${tx.id}`,
      subject: "Your uniDev download",
      html: `<p>Thank you for your order!</p>
<p>Your files are ready. Each link works for 14 days:</p>
<ul>${links.map((l) => `<li><a href="${esc(l.url)}">${esc(l.label)} (ZIP)</a></li>`).join("")}</ul>
<p>Open the README inside each ZIP for setup steps. Paddle has sent your receipt separately.</p>
<p>Need help or a new link? Just reply to this email.</p>
<p>uniDev</p>`,
    });
    delivered = r.ok;
  }

  // Owner copy: always sent, with what happened and (when needed) the links to forward.
  if (owner) {
    const status = delivered
      ? "The download email was sent to the buyer automatically."
      : !buyerEmail
        ? "Couldn't look up the buyer's email: check the order in Paddle."
        : !deliveryFrom
          ? "Automatic delivery is not active yet (no verified sending domain). Please forward the links below to the buyer."
          : "The delivery email failed to send. Please forward the links below to the buyer.";
    await sendEmail({
      to: owner,
      idempotencyKey: `owner-${tx.id}`,
      subject: `${live ? "New order" : "Test order"}: ${itemText}`,
      html: `<h2>${live ? "New order" : "Test order (sandbox)"}</h2>
<p><b>Items:</b> ${esc(itemText)}<br><b>Total:</b> ${esc(total)}<br>
<b>Buyer:</b> ${esc(buyerEmail ?? "(unknown)")}<br><b>Transaction:</b> ${esc(tx.id ?? "")}</p>
<p>${esc(status)}</p>
${unmatched.length ? `<p><b>Warning:</b> no files are linked to these price IDs: ${esc(unmatched.join(", "))}</p>` : ""}
${!secret ? "<p><b>Warning:</b> DOWNLOAD_SECRET is not set, so no download links could be created.</p>" : ""}
${links.length ? `<ul>${links.map((l) => `<li><a href="${esc(l.url)}">${esc(l.label)}</a></li>`).join("")}</ul>` : ""}`,
    });
  }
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

  let event: { event_type?: string; data?: TransactionData };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  if (event.event_type === "transaction.completed" && event.data) {
    try {
      await fulfil(event.data, live);
    } catch (err) {
      // Return 500 so Paddle retries; the idempotency keys prevent duplicate emails.
      console.error("[paddle-webhook] fulfilment failed", err);
      return new Response("Fulfilment failed", { status: 500 });
    }
  }

  return Response.json({ received: true });
}
