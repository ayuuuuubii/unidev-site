import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { money } from "@/lib/format";

export const metadata = { title: "Products" };

export default async function AdminProducts() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("products").select("id,slug,title,cover,kind,price_cents,currency,is_free,featured,status,sort").order("sort");
  return (
    <>
      <header className="ad-head">
        <div><h1>Products</h1><p>Prices, texts, pictures, files and visibility. Lower &ldquo;order&rdquo; numbers show first.</p></div>
        <Link className="mk-btn mk-btn-ink" href="/admin/products/new">Add a product</Link>
      </header>
      <section className="ad-card">
        <div className="ad-wrap-table"><table className="ad-table">
          <thead><tr><th /><th>Product</th><th>Type</th><th>Price</th><th>Status</th><th>Order</th><th /></tr></thead>
          <tbody>
            {(data ?? []).map((p) => (
              <tr key={p.id}>
                <td>{p.cover ? <img src={p.cover} alt="" /> : null}</td>
                <td><strong>{p.title}</strong><br /><small className="ad-muted">/{p.slug}</small></td>
                <td>{p.kind}</td>
                <td>{p.is_free ? "Free" : money(p.price_cents, p.currency)}</td>
                <td>
                  <span className={p.status === "published" ? "ad-pill is-on" : "ad-pill"}>{p.status === "published" ? "Visible" : "Hidden"}</span>{" "}
                  {p.featured && <span className="ad-pill is-violet">Featured</span>}
                </td>
                <td>{p.sort}</td>
                <td><Link className="mk-link" href={`/admin/products/${p.id}`}>Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>
    </>
  );
}
