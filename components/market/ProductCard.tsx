import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/lib/market";
import { formatList, money } from "@/lib/format";
import { toneOf } from "@/lib/tones";
import { FigmaIcon } from "@/components/market/FigmaIcon";
import { CardMedia } from "@/components/market/CardMedia";
import { BuyNow, HeartButton, OpenDemo } from "@/components/market/Actions";

const KIND_LABEL = { mobile: "iOS + Android", web: "Website", dashboard: "Dashboard" } as const;

/**
 * A product in a grid, after the Awwwards Market card: the device picture runs to the card's edges, then category,
 * name, price and "View product", then Open demo and Buy now.
 */
export function ProductCard({ product, categoryName, priority = false }: { product: Product; categoryName: string; priority?: boolean }) {
  const p = product;
  const shots = [p.cover, ...p.gallery.filter((g) => g !== p.cover)];
  return (
    <article className="mk-card">
      <div className={`mk-card-media is-${p.kind}`} style={{ ["--tone" as string]: toneOf(p.slug) }}>
        <div className="mk-card-tags">
          <span className={p.is_free ? "mk-chip mk-chip-free" : "mk-chip mk-chip-line"}>{p.is_free ? "Free" : KIND_LABEL[p.kind]}</span>
          {p.formats.includes("figma") && <span className="mk-chip mk-chip-line mk-chip-figma"><FigmaIcon /> Figma</span>}
          <HeartButton productId={p.id} title={p.title} />
        </div>
        <CardMedia kind={p.kind} shots={shots} title={p.title} priority={priority} />
      </div>
      <div className="mk-card-body">
        <span className="mk-card-cat">{categoryName}</span>
        <div className="mk-card-row">
          <Link className="mk-card-title" href={`/product/${p.slug}`}>{p.title}</Link>
          <span className={p.is_free ? "mk-price is-free" : "mk-price"}>
            {p.compare_cents ? <s>{money(p.compare_cents)}</s> : null}
            {p.is_free ? "Free" : money(p.price_cents, p.currency)}
          </span>
        </div>
        <span className="mk-card-view">View product <ArrowRight aria-hidden="true" /></span>
      </div>
      <div className="mk-card-actions">
        <OpenDemo href={p.demo_url} className="mk-btn mk-btn-line mk-btn-sm" />
        <BuyNow slug={p.slug} free={p.is_free} className="mk-btn mk-btn-ink mk-btn-sm" />
      </div>
      <span className="mk-sr">Formats: {formatList(p.formats)}</span>
    </article>
  );
}
