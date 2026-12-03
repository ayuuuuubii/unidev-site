import { Status, Title } from "@/components/market/AccountBits";
import { TicketForm } from "@/components/market/AccountForms";
import { owned } from "@/lib/account";
import { supabaseServer } from "@/lib/supabase/server";
import { shortDate } from "@/lib/format";
import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Support Center" };

const TOPIC: Record<string, string> = {
  missing_download: "Missing download", zip_problem: "ZIP problem", missing_files: "Missing files", figma_access: "Figma access",
  payment: "Payment", invoice: "Invoice", other: "Other",
};

export default async function Support({ searchParams }: { searchParams: Promise<{ category?: string; product?: string; order?: string }> }) {
  const supabase = await supabaseServer();
  const [items, orders, tickets, preset] = await Promise.all([
    owned(),
    supabase.from("orders").select("id,number").neq("status", "pending").order("created_at", { ascending: false }),
    supabase.from("support_tickets").select("id,number,category,description,status,created_at").order("created_at", { ascending: false }),
    searchParams,
  ]);
  const products = items.filter((i) => i.product).map((i) => ({ id: i.product!.id, title: i.product!.title }));
  return (
    <>
      <Title title="Support Center" sub={`Tell us what's wrong and we'll reply by email, usually within one business day. You can also write to ${LEGAL.email}.`} />
      <section className="mk-box">
        <h2>Open a ticket</h2>
        <TicketForm products={products} orders={(orders.data ?? []) as { id: string; number: number }[]} preset={preset} />
      </section>
      {(tickets.data ?? []).length > 0 && (
        <section className="mk-box">
          <h2>Your tickets</h2>
          <div className="mk-table-wrap">
            <table className="mk-table">
              <thead><tr><th>Ticket</th><th>Topic</th><th>Message</th><th>Opened</th><th>Status</th></tr></thead>
              <tbody>
                {(tickets.data ?? []).map((t) => (
                  <tr key={t.id}>
                    <td>#{t.number}</td><td>{TOPIC[t.category] ?? t.category}</td>
                    <td style={{ maxWidth: 320, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.description}</td>
                    <td className="is-num">{shortDate(t.created_at)}</td><td><Status value={t.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
