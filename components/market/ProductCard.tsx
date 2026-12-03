import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/market";
import { formatList, money } from "@/lib/format";
import { toneOf } from "@/lib/tones";
import { MiniPhone } from "@/components/market/Phone";
import { BuyNow, HeartButton, OpenDemo } from "@/components/market/Actions";

const KIND_LABEL = { mobile: "Mobile UI", web: "Website", dashboard: "Dashboard" } as const;

/** A product in a grid: a large preview, name, category, price, formats, Open demo and Buy now. */
export function ProductCard({ product, categoryName, priority = false }: { product: Product; categoryName: string; priority?: boolean }) {
  const p = product;
  const shots = [p.cover, ...p.gallery.filter((g) => g !== p.cover)];
  return (
    <article className="mk-card">
      <div className={`mk-card-media is-${p.kind}`} style={{ ["--tone" as string]: toneOf(p.slug) }}>
        <div className="mk-card-tags">
          <span className={p.is_free ? "mk-chip mk-chip-free" : "mk-chip mk-chip-line"}>{p.is_free ? "Free" : categoryName}</span>
          <HeartButton productId={p.id} title={p.title} />
        </div>
        {p.kind === "mobile" ? (
          <div className="mk-card-phones">
            <MiniPhone src={shots[0]} alt={`${p.title}, first screen`} sizes="(max-width: 767px) 22vw, 140px" />
            <MiniPhone src={shots[1] ?? shots[0]} alt={`${p.title}, second screen`} sizes="(max-width: 767px) 22vw, 140px" />
          </div>
        ) : (
          <Image src={p.cover} alt={`${p.title} preview`} width={1440} height={900} sizes="(max-width: 767px) 50vw, (max-width: 1180px) 33vw, 320px" priority={priority} />
        )}
      </div>
      <div className="mk-card-body">
        <div className="mk-card-row">
          <Link className="mk-card-title" href={`/product/${p.slug}`}>
            {p.title}
          </Link>
          <span className={p.is_free ? "mk-price is-free" : "mk-price"}>
            {p.compare_cents ? <s>{money(p.compare_cents)}</s> : null}
            {money(p.price_cents, p.currency)}
          </span>
        </div>
        <div className="mk-card-meta">
          <span>{KIND_LABEL[p.kind]}</span>
          <span className="mk-formats">
            {p.formats.map((f) => (
              <span key={f} className="mk-chip">{f === "zip" ? "ZIP" : "Figma"}</span>
            ))}
          </span>
        </div>
      </div>
      <div className="mk-card-actions">
        <OpenDemo href={p.demo_url} className="mk-btn mk-btn-line" />
        <BuyNow slug={p.slug} free={p.is_free} />
      </div>
      <span className="mk-sr">Formats: {formatList(p.formats)}</span>
    </article>
  );
}
