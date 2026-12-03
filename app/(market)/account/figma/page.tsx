import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Empty, Thumb, Title } from "@/components/market/AccountBits";
import { FigmaIcon } from "@/components/market/FigmaIcon";
import { owned } from "@/lib/account";

export const metadata = { title: "Figma Resources" };

export default async function Figma() {
  const items = (await owned()).filter((i) => i.status === "active" && i.product?.formats.includes("figma"));
  return (
    <>
      <Title title="Figma Resources" sub="Figma files that come with your products. Open one, then press Duplicate to copy it into your own workspace." />
      {items.length === 0 ? (
        <Empty icon={<FigmaIcon style={{ width: 32, height: 32 }} />} title="No Figma files yet" text="Products marked Figma on their page include a Figma file. Once you own one, it appears here." href="/templates" action="Browse templates" />
      ) : (
        <ul className="mk-lines">
          {items.map((i) => (
            <li key={i.product_id} className="mk-line" style={{ gridTemplateColumns: "88px 1fr auto" }}>
              <Thumb src={i.product!.cover} mobile={i.product!.kind === "mobile"} />
              <div><h3>{i.product!.title}</h3><small style={{ color: "var(--mk-ink-3)" }}>Version {i.product!.version}</small></div>
              <div className="mk-line-side">
                <a className="mk-btn mk-btn-ink mk-btn-sm" href={`/api/files/${i.product_id}?kind=figma`} target="_blank" rel="noreferrer"><FigmaIcon /> Open in Figma <ExternalLink aria-hidden="true" /></a>
                <Link className="mk-link" style={{ fontSize: 13 }} href={`/account/support?category=figma_access&product=${i.product_id}`}>Can&apos;t open it?</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
