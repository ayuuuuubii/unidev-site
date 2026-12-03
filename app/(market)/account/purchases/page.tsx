import Link from "next/link";
import { Package } from "lucide-react";
import { GetFiles } from "@/components/market/GetFiles";
import { Empty, Status, Thumb, Title } from "@/components/market/AccountBits";
import { owned } from "@/lib/account";
import { formatList, shortDate } from "@/lib/format";

export const metadata = { title: "My Purchases" };

export default async function Purchases() {
  const items = (await owned()).filter((i) => i.product);
  return (
    <>
      <Title title="My Purchases" sub="Every product you own, with its license. Updates are included." />
      {items.length === 0 ? (
        <Empty icon={<Package aria-hidden="true" />} title="No purchases yet" text="When you buy a template or app design it appears here for good." href="/templates" action="Explore templates" />
      ) : (
        <ul className="mk-lines">
          {items.map((i) => (
            <li key={i.product_id} className="mk-line" style={{ gridTemplateColumns: "88px 1fr auto" }}>
              <Thumb src={i.product!.cover} mobile={i.product!.kind === "mobile"} />
              <div style={{ display: "grid", gap: 4 }}>
                <h3><Link href={`/product/${i.product!.slug}`} style={{ color: "inherit", textDecoration: "none" }}>{i.product!.title}</Link></h3>
                <small style={{ color: "var(--mk-ink-3)" }}>{formatList(i.product!.formats)} · Version {i.product!.version} · Standard license · Owned since {shortDate(i.granted_at)}</small>
                <Status value={i.status} />
              </div>
              <div className="mk-line-side">
                {i.status === "active" ? (
                  <GetFiles id={i.product_id} slug={i.product!.slug} formats={i.product!.formats} />
                ) : (
                  <small style={{ color: "var(--mk-ink-3)" }}>Refunded</small>
                )}
                {i.order_id && <Link className="mk-link" style={{ fontSize: 13 }} href={`/account/orders/${i.order_id}`}>View order</Link>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
