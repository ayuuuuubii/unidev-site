import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CheckCircle2, Clock, Download, FileText, XCircle } from "lucide-react";
import { OrderPoller } from "@/components/market/OrderPoller";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { money } from "@/lib/format";
import { GetFiles } from "@/components/market/GetFiles";
import { ClaudeIcon } from "@/components/market/ClaudeIcon";
import type { Format } from "@/lib/market";

export const metadata: Metadata = { title: "Order status", robots: { index: false } };

type Search = Promise<{ order?: string }>;

export default function SuccessPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mk-wrap" style={{ paddingBlock: "clamp(36px, 6vw, 88px)", maxWidth: 720 }}>
      <Suspense fallback={<div className="mk-skel" aria-busy="true" />}>
        <Status searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const UUID = /^[0-9a-f-]{36}$/i;

async function Status({ searchParams }: { searchParams: Search }) {
  const { order: id } = await searchParams;
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/checkout/success${id ? `?order=${id}` : ""}`)}`);
  if (!id || !UUID.test(id)) redirect("/account/orders");

  const supabase = await supabaseServer();
  const { data: order } = await supabase
    .from("orders")
    .select("id,number,status,total_cents,currency,order_items(title,price_cents,product_id,product:products(slug,formats))")
    .eq("id", id)
    .maybeSingle();
  if (!order) redirect("/account/orders");

  const done = order.status === "paid" || order.status === "free";
  type Item = { title: string; price_cents: number; product_id: string; product: { slug: string; formats: Format[] } | null };
  const items = (order.order_items ?? []) as unknown as Item[];

  return (
    <section className="mk-box" style={{ gap: 20 }} aria-live="polite">
      <OrderPoller status={order.status} />
      {done ? (
        <>
          <CheckCircle2 aria-hidden="true" style={{ width: 44, height: 44, color: "var(--mk-free)" }} />
          <h1 className="mk-h2">Your files are ready.</h1>
          <p style={{ color: "var(--mk-ink-2)" }}>Order #{order.number} is confirmed. Everything is in your account, and you can download it again any time. We&apos;ve also emailed you a copy.</p>
        </>
      ) : order.status === "pending" ? (
        <>
          <Clock aria-hidden="true" style={{ width: 44, height: 44, color: "var(--mk-violet)" }} />
          <h1 className="mk-h2">Confirming your payment…</h1>
          <p style={{ color: "var(--mk-ink-2)" }}>Polar is confirming order #{order.number}. This usually takes a few seconds and the page updates by itself. If you closed the payment page without paying, nothing has been charged.</p>
        </>
      ) : (
        <>
          <XCircle aria-hidden="true" style={{ width: 44, height: 44, color: "var(--mk-danger)" }} />
          <h1 className="mk-h2">This order is {order.status}.</h1>
          <p style={{ color: "var(--mk-ink-2)" }}>Order #{order.number} did not go through. You can try again from your cart, or contact support if you were charged.</p>
        </>
      )}

      {done && (
        <div className="mk-next">
          <h2 style={{ fontSize: 18 }}>Get your files</h2>
          {items.filter((i) => i.product).map((i) => (
            <div key={i.product_id} className="mk-next-row">
              <strong>{i.title}</strong>
              <GetFiles id={i.product_id} slug={i.product!.slug} formats={i.product!.formats} />
            </div>
          ))}
          <p style={{ color: "var(--mk-ink-3)", fontSize: 14 }}>New to Claude connectors? <Link className="mk-link" href="/account/claude"><ClaudeIcon className="mk-inline-logo" /> See the one-minute guide</Link>.</p>
        </div>
      )}

      <div style={{ display: "grid", gap: 8 }}>
        {items.map((i) => (
          <div key={i.title} className="mk-sum-row"><span>{i.title}</span><span>{money(i.price_cents, order.currency)}</span></div>
        ))}
        <div className="mk-sum-row is-total"><span>Total</span><span>{money(order.total_cents, order.currency)}</span></div>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {done ? (
          <>
            <Link className="mk-btn mk-btn-line mk-btn-lg" href="/account/downloads"><Download aria-hidden="true" /> All my downloads</Link>
            <Link className="mk-btn mk-btn-line mk-btn-lg" href={`/account/orders/${order.id}`}><FileText aria-hidden="true" /> View order</Link>
          </>
        ) : order.status === "pending" ? (
          <Link className="mk-btn mk-btn-line mk-btn-lg" href="/account/support">Payment taking long? Contact support</Link>
        ) : (
          <Link className="mk-btn mk-btn-ink mk-btn-lg" href="/cart">Back to cart</Link>
        )}
      </div>
    </section>
  );
}
