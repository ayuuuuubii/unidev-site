import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { money, shortDate } from "@/lib/format";

export const metadata = { title: "Overview" };

export default async function AdminHome() {
  const { supabase } = await requireAdmin();
  const [products, pages, orders, tickets] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }),
    supabase.from("pages").select("slug", { count: "exact", head: true }),
    supabase.from("orders").select("id,number,status,total_cents,currency,created_at").neq("status", "pending").order("created_at", { ascending: false }).limit(8),
    supabase.from("support_tickets").select("id", { count: "exact", head: true }).neq("status", "resolved"),
  ]);
  const list = orders.data ?? [];
  const revenue = list.filter((o) => o.status === "paid").reduce((n, o) => n + o.total_cents, 0);

  return (
    <>
      <header className="ad-head"><div><h1>Overview</h1><p>Change your products, pages, colours and texts here. Changes show on the site within a minute.</p></div></header>
      <div className="ad-stats">
        <div className="ad-stat"><span>Products</span><strong>{products.count ?? 0}</strong></div>
        <div className="ad-stat"><span>Builder pages</span><strong>{pages.count ?? 0}</strong></div>
        <div className="ad-stat"><span>Revenue (last orders)</span><strong>{money(revenue) === "Free" ? "$0" : money(revenue)}</strong></div>
        <div className="ad-stat"><span>Open tickets</span><strong>{tickets.count ?? 0}</strong></div>
      </div>
      <section className="ad-card">
        <h2>Quick actions</h2>
        <div className="ad-actions">
          <Link className="mk-btn mk-btn-ink mk-btn-sm" href="/admin/products/new">Add a product</Link>
          <Link className="mk-btn mk-btn-line mk-btn-sm" href="/admin/pages/home">Edit the home page</Link>
          <Link className="mk-btn mk-btn-line mk-btn-sm" href="/admin/pages">New page</Link>
          <Link className="mk-btn mk-btn-line mk-btn-sm" href="/admin/theme">Colours & texts</Link>
        </div>
      </section>
      <section className="ad-card">
        <h2>Latest orders</h2>
        {list.length === 0 ? <p className="ad-muted">No orders yet.</p> : (
          <div className="ad-wrap-table"><table className="ad-table">
            <thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th></tr></thead>
            <tbody>{list.map((o) => <tr key={o.id}><td>#{o.number}</td><td>{shortDate(o.created_at)}</td><td><span className={o.status === "paid" ? "ad-pill is-on" : "ad-pill"}>{o.status}</span></td><td>{money(o.total_cents, o.currency)}</td></tr>)}</tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
