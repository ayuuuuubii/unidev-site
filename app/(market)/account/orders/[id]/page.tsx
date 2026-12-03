import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Download, FileText, LifeBuoy } from "lucide-react";
import { Status, Title } from "@/components/market/AccountBits";
import { ResendEmail } from "@/components/market/AccountForms";
import { supabaseServer } from "@/lib/supabase/server";
import { money, shortDate } from "@/lib/format";

export const metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await supabaseServer();
  const { data: o } = await supabase
    .from("orders")
    .select("id,number,status,subtotal_cents,tax_cents,total_cents,currency,created_at,paid_at,provider,order_items(product_id,title,version,price_cents),invoices(id,number)")
    .eq("id", id)
    .maybeSingle();
  if (!o) notFound();
  const inv = (Array.isArray(o.invoices) ? o.invoices[0] : o.invoices) as { id: string; number: string } | null;
  const done = o.status === "paid" || o.status === "free";

  return (
    <>
      <Link className="mk-link" href="/account/orders" style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 14 }}><ChevronLeft aria-hidden="true" style={{ width: 16, height: 16 }} /> Order history</Link>
      <Title title={`Order #${o.number}`} sub={`Placed ${shortDate(o.created_at)}${o.paid_at ? `, confirmed ${shortDate(o.paid_at)}` : ""}`}>
        <Status value={o.status} />
      </Title>
      <section className="mk-box">
        <h2>Items</h2>
        <div className="mk-table-wrap">
          <table className="mk-table">
            <thead><tr><th>Product</th><th>Version</th><th>Price</th><th /></tr></thead>
            <tbody>
              {(o.order_items as { product_id: string; title: string; version: string; price_cents: number }[]).map((i) => (
                <tr key={i.product_id}>
                  <td>{i.title}</td><td>{i.version}</td><td className="is-num">{money(i.price_cents, o.currency)}</td>
                  <td>{done && <a className="mk-link" href={`/api/files/${i.product_id}`}>Download</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: "grid", gap: 8, maxWidth: 320, marginLeft: "auto", width: "100%" }}>
          <div className="mk-sum-row"><span>Subtotal</span><span>{money(o.subtotal_cents, o.currency)}</span></div>
          <div className="mk-sum-row"><span>Sales tax / VAT</span><span>{o.tax_cents ? money(o.tax_cents, o.currency) : "$0"}</span></div>
          <div className="mk-sum-row is-total"><span>Total</span><span>{money(o.total_cents, o.currency)}</span></div>
        </div>
      </section>
      <section className="mk-box">
        <h2>Files, invoice and help</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "start" }}>
          {done && <Link className="mk-btn mk-btn-lime" href="/account/downloads"><Download aria-hidden="true" /> My Downloads</Link>}
          {inv && <a className="mk-btn mk-btn-line" href={`/api/invoices/${inv.id}`}><FileText aria-hidden="true" /> Invoice {inv.number} (PDF)</a>}
          <Link className="mk-btn mk-btn-ghost" href={`/account/support?order=${o.id}`}><LifeBuoy aria-hidden="true" /> Get help with this order</Link>
        </div>
        {done && <div style={{ maxWidth: 420 }}><ResendEmail order={o.id} /></div>}
        <p style={{ color: "var(--mk-ink-3)", fontSize: 13 }}>Payments are processed by Polar, our merchant of record. Your bank statement shows a charge from Polar.</p>
      </section>
    </>
  );
}
