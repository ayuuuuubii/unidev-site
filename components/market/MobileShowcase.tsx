import Link from "next/link";
import type { Product } from "@/lib/market";
import { formatList, money } from "@/lib/format";
import { toneOf } from "@/lib/tones";
import { MiniPhone, Phone } from "@/components/market/Phone";
import { BuyNow, OpenDemo } from "@/components/market/Actions";

/**
 * Phones only: the signature showcase. Each mobile design stands in a realistic phone with its real screens,
 * followed by its name, a line about it, the price, formats and Buy now / Open demo.
 */
export function MobileShowcase({ products }: { products: Product[] }) {
  return (
    <div className="mk-show" aria-label="Mobile app designs">
      {products.map((p, i) => (
        <article key={p.id} className="mk-show-item mk-reveal" style={{ ["--tone" as string]: toneOf(p.slug) }}>
          <Link href={`/product/${p.slug}`} className="mk-show-phone" aria-label={`${p.title}: see details`}>
            {p.gallery[1] && (
              <span className="mk-show-peek is-l" aria-hidden="true">
                <MiniPhone src={p.gallery[0]} alt="" sizes="30vw" />
              </span>
            )}
            <Phone src={p.cover} alt={`${p.title} home screen`} sizes="66vw" priority={i === 0} />
            {p.gallery[1] && (
              <span className="mk-show-peek is-r" aria-hidden="true">
                <MiniPhone src={p.gallery[1]} alt="" sizes="30vw" />
              </span>
            )}
          </Link>
          <div className="mk-show-text">
            <span className="mk-formats">
              <span className="mk-chip mk-chip-line">{formatList(p.formats)}</span>
              <span className="mk-chip mk-chip-line">iOS + Android</span>
            </span>
            <h3>{p.title}</h3>
            <p>{p.tagline}</p>
          </div>
          <div className="mk-show-buy">
            <span className={p.is_free ? "mk-price is-free" : "mk-price"}>{money(p.price_cents, p.currency)}</span>
            <span className="mk-muted mk-small">One-time payment</span>
          </div>
          <div className="mk-show-actions">
            <BuyNow slug={p.slug} free={p.is_free} className="mk-btn mk-btn-lime" />
            <OpenDemo href={p.demo_url} />
          </div>
        </article>
      ))}
    </div>
  );
}
