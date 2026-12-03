import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import { ClaudeIcon } from "@/components/market/ClaudeIcon";
import { GetFiles } from "@/components/market/GetFiles";
import { Empty, Status, Thumb, Title } from "@/components/market/AccountBits";
import { orders, owned, requireUser } from "@/lib/account";
import { supabaseServer } from "@/lib/supabase/server";
import { money, shortDate } from "@/lib/format";

export const metadata = { title: "Overview" };

export default async function Overview({ searchParams }: { searchParams: Promise<{ password?: string }> }) {
  const user = await requireUser();
  const supabase = await supabaseServer();
  const [items, list, tickets, sp] = await Promise.all([
    owned(), orders(),
    supabase.from("support_tickets").select("id", { count: "exact", head: true }).neq("status", "resolved"),
    searchParams,
  ]);
  const active = items.filter((i) => i.status === "active" && i.product);
  const spent = list.filter((o) => o.status === "paid").reduce((n, o) => n + o.total_cents, 0);
  const name = (user.user_metadata?.full_name as string | undefined)?.split(" ")[0];

  return (
    <>
      <Title title={name ? `Hi ${name}` : "Your account"} sub="Your products, downloads and orders in one place." />
      {sp.password === "updated" && <div className="mk-alert mk-alert-ok" role="status">Your new password is saved.</div>}
      <div className="mk-stats">
        <div className="mk-stat"><span>Products owned</span><strong>{active.length}</strong></div>
        <div className="mk-stat"><span>Orders</span><strong>{list.length}</strong></div>
        <div className="mk-stat"><span>Total spent</span><strong>{money(spent) === "Free" ? "$0" : money(spent)}</strong></div>
        <div className="mk-stat"><span>Open tickets</span><strong>{tickets.count ?? 0}</strong></div>
      </div>

      <section className="mk-box">
        <div className="mk-box-head"><h2>Recent purchases</h2><Link className="mk-link" href="/account/downloads">All downloads</Link></div>
        {active.length === 0 ? (
          <Empty icon={<Package aria-hidden="true" />} title="Nothing here yet" text="Products you buy or claim for free show up here, ready to download." href="/templates" action="Explore templates" />
        ) : (
          <ul className="mk-lines">
            {active.slice(0, 4).map((i) => (
              <li key={i.product_id} className="mk-line" style={{ gridTemplateColumns: "88px 1fr auto" }}>
                <Thumb src={i.product!.cover} mobile={i.product!.kind === "mobile"} />
                <div><h3>{i.product!.title}</h3><small style={{ color: "var(--mk-ink-3)" }}>Version {i.product!.version} · since {shortDate(i.granted_at)}</small></div>
                <GetFiles id={i.product_id} slug={i.product!.slug} formats={i.product!.formats} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {active.length > 0 && (
        <section className="mk-box mk-claude-cta">
          <ClaudeIcon />
          <div><h2>Let Claude adapt your designs</h2><p>Connect your own Claude to uniDev in about a minute. It reads the designs you own and rebuilds them with your brand and your data.</p></div>
          <Link className="mk-btn mk-btn-ink" href="/account/claude">Connect Claude</Link>
        </section>
      )}

      {list.length > 0 && (
        <section className="mk-box">
          <div className="mk-box-head"><h2>Latest orders</h2><Link className="mk-link" href="/account/orders">Order history</Link></div>
          <div className="mk-table-wrap">
            <table className="mk-table">
              <thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th><th /></tr></thead>
              <tbody>
                {list.slice(0, 3).map((o) => (
                  <tr key={o.id}>
                    <td>#{o.number}</td><td className="is-num">{shortDate(o.created_at)}</td><td><Status value={o.status} /></td>
                    <td className="is-num">{money(o.total_cents, o.currency)}</td>
                    <td><Link className="mk-link" href={`/account/orders/${o.id}`}>View <ArrowRight aria-hidden="true" style={{ width: 14, height: 14, verticalAlign: "-2px" }} /></Link></td>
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
