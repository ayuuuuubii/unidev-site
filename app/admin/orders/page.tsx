import { requireAdmin } from "@/lib/admin";
import { supabaseAdmin, hasAdmin } from "@/lib/supabase/admin";
import { money, shortDate } from "@/lib/format";
import { grantAccess } from "./actions";

export const metadata = { title: "Orders & access" };

export default async function Orders({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const [{ supabase }, sp] = await Promise.all([requireAdmin(), searchParams]);
  const [{ data: orders }, { data: products }] = await Promise.all([
    supabase.from("orders").select("id,number,user_id,status,total_cents,currency,created_at,order_items(title)").neq("status", "pending").order("created_at", { ascending: false }).limit(100),
    supabase.from("products").select("id,title").order("title"),
  ]);
  // Customer emails live in Supabase Auth, readable only with the secret key (after the admin check above).
  const emails = new Map<string, string>();
  if (hasAdmin()) {
    const { data } = await supabaseAdmin().auth.admin.listUsers({ perPage: 1000 });
    data?.users.forEach((u) => emails.set(u.id, u.email ?? ""));
  }

  return (
    <>
      <header className="ad-head"><div><h1>Orders & access</h1><p>Every order, and a way to give a customer a product by hand (a gift, a fix, a partner).</p></div></header>
      {sp.ok && <div className="ad-ok" role="status">{sp.ok}</div>}
      {sp.error && <div className="ad-bad" role="alert">{sp.error}</div>}

      <section className="ad-card">
        <h2>Give a product to a customer</h2>
        <form action={grantAccess} className="ad-grid3" style={{ alignItems: "end" }}>
          <label className="ad-field"><span>Customer email (must have an account)</span><input name="email" type="email" required /></label>
          <label className="ad-field"><span>Product</span>
            <select name="product_id" required defaultValue=""><option value="" disabled>Choose…</option>{(products ?? []).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
          </label>
          <div className="ad-actions"><button className="mk-btn mk-btn-ink">Give access</button></div>
        </form>
      </section>

      <section className="ad-card">
        <h2>Orders</h2>
        {(orders ?? []).length === 0 ? <p className="ad-muted">No orders yet.</p> : (
          <div className="ad-wrap-table"><table className="ad-table">
            <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Products</th><th>Status</th><th>Total</th></tr></thead>
            <tbody>
              {(orders ?? []).map((o) => (
                <tr key={o.id}>
                  <td>#{o.number}</td><td>{shortDate(o.created_at)}</td><td>{emails.get(o.user_id) ?? "—"}</td>
                  <td>{(o.order_items as { title: string }[]).map((i) => i.title).join(", ")}</td>
                  <td><span className={o.status === "paid" || o.status === "free" ? "ad-pill is-on" : "ad-pill"}>{o.status}</span></td>
                  <td>{money(o.total_cents, o.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
