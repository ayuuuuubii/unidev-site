import Link from "next/link";
import { Receipt } from "lucide-react";
import { Empty, Status, Title } from "@/components/market/AccountBits";
import { invoiceOf, orders } from "@/lib/account";
import { money, shortDate } from "@/lib/format";

export const metadata = { title: "Order History" };

export default async function Orders() {
  const list = await orders();
  return (
    <>
      <Title title="Order History" sub="Every order you've placed, kept permanently." />
      {list.length === 0 ? (
        <Empty icon={<Receipt aria-hidden="true" />} title="No orders yet" text="Your orders and their invoices will be listed here." href="/templates" action="Explore templates" />
      ) : (
        <div className="mk-table-wrap">
          <table className="mk-table">
            <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Status</th><th>Total</th><th>Invoice</th><th /></tr></thead>
            <tbody>
              {list.map((o) => {
                const inv = invoiceOf(o);
                return (
                  <tr key={o.id}>
                    <td>#{o.number}</td>
                    <td className="is-num">{shortDate(o.created_at)}</td>
                    <td>{o.order_items.map((i) => i.title).join(", ")}</td>
                    <td><Status value={o.status} /></td>
                    <td className="is-num">{money(o.total_cents, o.currency)}</td>
                    <td>{inv ? <a className="mk-link" href={`/api/invoices/${inv.id}`}>PDF</a> : <span style={{ color: "var(--mk-ink-3)" }}>-</span>}</td>
                    <td><Link className="mk-link" href={`/account/orders/${o.id}`}>Details</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
