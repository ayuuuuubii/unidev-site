import Link from "next/link";
import { FileText } from "lucide-react";
import { Empty, Title } from "@/components/market/AccountBits";
import { supabaseServer } from "@/lib/supabase/server";
import { money, shortDate } from "@/lib/format";

export const metadata = { title: "Invoices" };

export default async function Invoices() {
  const supabase = await supabaseServer();
  const { data } = await supabase.from("invoices").select("id,number,created_at,orders(id,number,total_cents,currency,status)").order("created_at", { ascending: false });
  const list = (data ?? []).map((i) => ({ ...i, order: (Array.isArray(i.orders) ? i.orders[0] : i.orders) as { id: string; number: number; total_cents: number; currency: string; status: string } }));
  return (
    <>
      <Title title="Invoices" sub="A PDF invoice for every paid order, made from your billing details. Update them in Account Settings." />
      {list.length === 0 ? (
        <Empty icon={<FileText aria-hidden="true" />} title="No invoices yet" text="An invoice is created for every paid order. Free products don't need one." />
      ) : (
        <div className="mk-table-wrap">
          <table className="mk-table">
            <thead><tr><th>Invoice</th><th>Date</th><th>Order</th><th>Total</th><th /></tr></thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.id}>
                  <td>{i.number}{i.order.status === "refunded" ? " (refunded)" : ""}</td>
                  <td className="is-num">{shortDate(i.created_at)}</td>
                  <td><Link className="mk-link" href={`/account/orders/${i.order.id}`}>#{i.order.number}</Link></td>
                  <td className="is-num">{money(i.order.total_cents, i.order.currency)}</td>
                  <td><a className="mk-btn mk-btn-line mk-btn-sm" href={`/api/invoices/${i.id}`}>Download PDF</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
