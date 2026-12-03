import Link from "next/link";
import { Download, LifeBuoy } from "lucide-react";
import { Empty, Thumb, Title } from "@/components/market/AccountBits";
import { FigmaIcon } from "@/components/market/FigmaIcon";
import { owned } from "@/lib/account";
import { supabaseServer } from "@/lib/supabase/server";
import { shortDate } from "@/lib/format";

export const metadata = { title: "My Downloads" };

export default async function Downloads() {
  const supabase = await supabaseServer();
  const [items, log] = await Promise.all([
    owned(),
    supabase.from("downloads").select("product_id,file_version,downloaded_at,products(title)").order("downloaded_at", { ascending: false }).limit(20),
  ]);
  const active = items.filter((i) => i.status === "active" && i.product);
  const last = new Map<string, string>();
  for (const d of log.data ?? []) if (!last.has(d.product_id)) last.set(d.product_id, d.downloaded_at);

  return (
    <>
      <Title title="My Downloads" sub="Download any product again, as often as you need. Links are made fresh each time you press Download." />
      {active.length === 0 ? (
        <Empty icon={<Download aria-hidden="true" />} title="No downloads yet" text="Buy a product or claim a free one, and its files will be here." href="/freebies" action="See free templates" />
      ) : (
        <ul className="mk-lines">
          {active.map((i) => {
            const p = i.product!;
            return (
              <li key={p.id} className="mk-line" style={{ gridTemplateColumns: "88px 1fr auto" }}>
                <Thumb src={p.cover} mobile={p.kind === "mobile"} />
                <div style={{ display: "grid", gap: 4 }}>
                  <h3>{p.title}</h3>
                  <small style={{ color: "var(--mk-ink-3)" }}>Version {p.version}, updated {shortDate(p.updated_at)}{last.has(p.id) ? ` · last downloaded ${shortDate(last.get(p.id)!)}` : ""}</small>
                </div>
                <div className="mk-line-side" style={{ display: "flex", flexWrap: "wrap", justifyContent: "end", gap: 8 }}>
                  {p.formats.includes("zip") && <a className="mk-btn mk-btn-lime mk-btn-sm" href={`/api/files/${p.id}`}><Download aria-hidden="true" /> Download ZIP</a>}
                  {p.formats.includes("figma") && <a className="mk-btn mk-btn-line mk-btn-sm" href={`/api/files/${p.id}?kind=figma`} target="_blank" rel="noreferrer"><FigmaIcon aria-hidden="true" /> Open Figma</a>}
                  <Link className="mk-btn mk-btn-ghost mk-btn-sm" href={`/account/support?category=zip_problem&product=${p.id}`}><LifeBuoy aria-hidden="true" /> Report a problem</Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {(log.data ?? []).length > 0 && (
        <section className="mk-box">
          <h2>Download history</h2>
          <div className="mk-table-wrap">
            <table className="mk-table">
              <thead><tr><th>Product</th><th>File</th><th>Date</th></tr></thead>
              <tbody>
                {(log.data ?? []).map((d, n) => (
                  <tr key={n}>
                    <td>{(Array.isArray(d.products) ? d.products[0] : d.products as { title: string } | null)?.title ?? "Product"}</td>
                    <td>{d.file_version === "figma" ? "Figma file" : `ZIP, version ${d.file_version}`}</td>
                    <td className="is-num">{new Date(d.downloaded_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <p style={{ color: "var(--mk-ink-3)", fontSize: 14 }}>Missing a purchase email? Open the order in <Link className="mk-link" href="/account/orders">Order history</Link> and press Resend purchase email.</p>
    </>
  );
}
