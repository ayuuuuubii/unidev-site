import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Category, Product } from "@/lib/market";

const count = (n: number) => `${n} ${n === 1 ? "design" : "designs"}`;

/**
 * Browse by category as a bento: Mobile UI takes the big dark tile, the others share the rest. Each tile moves when
 * you point at it: phones fan out, the chart draws, browser windows spread, shop cards shuffle.
 */
export function CategoryBento({ categories, products }: { categories: Category[]; products: Product[] }) {
  const of = (slug: string) => products.filter((p) => p.category_slug === slug);
  const cat = (slug: string) => categories.find((c) => c.slug === slug);
  const mobile = of("mobile-ui");
  const dash = of("dashboards");
  const land = of("landing-pages");
  const shop = of("e-commerce");

  return (
    <div className="mk-bento">
      {cat("mobile-ui") && (
        <Link href="/category/mobile-ui" className="mk-tile mk-tile-mobile">
          <div className="mk-tile-text">
            <span className="mk-tile-count">{count(mobile.length)}</span>
            <h3>Mobile UI</h3>
            <p>Complete app designs for iOS and Android, every screen built in code.</p>
          </div>
          <div className="mk-tile-phones" aria-hidden="true">
            {mobile.slice(0, 3).map((p) => (
              <span key={p.id} className="mk-phone"><span className="mk-phone-screen"><Image src={p.cover} alt="" fill sizes="(max-width: 767px) 30vw, 200px" /></span></span>
            ))}
          </div>
          <span className="mk-tile-go" aria-hidden="true"><ArrowUpRight /></span>
        </Link>
      )}

      {cat("dashboards") && (
        <Link href="/category/dashboards" className="mk-tile mk-tile-dash">
          <div className="mk-tile-text">
            <span className="mk-tile-count">{count(dash.length)}</span>
            <h3>Dashboards</h3>
            <p>Admin and analytics screens with charts, tables and settings.</p>
          </div>
          <svg className="mk-tile-chart" viewBox="0 0 320 120" aria-hidden="true" preserveAspectRatio="none">
            <path className="area" d="M0 96 C30 90 40 70 70 72 S120 40 150 50 S200 86 230 60 S280 20 320 26 V120 H0Z" />
            <path className="line" d="M0 96 C30 90 40 70 70 72 S120 40 150 50 S200 86 230 60 S280 20 320 26" pathLength={1} />
          </svg>
          {dash[0] && <div className="mk-tile-shot"><Image src={dash[0].cover} alt="" fill sizes="(max-width: 767px) 80vw, 420px" /></div>}
          <span className="mk-tile-go" aria-hidden="true"><ArrowUpRight /></span>
        </Link>
      )}

      {cat("landing-pages") && (
        <Link href="/category/landing-pages" className="mk-tile mk-tile-land">
          <div className="mk-tile-text">
            <span className="mk-tile-count">{count(land.length)}</span>
            <h3>Landing pages</h3>
          </div>
          <div className="mk-tile-windows" aria-hidden="true">
            {land.slice(0, 3).map((p) => (
              <span key={p.id} className="mk-window"><i /><span><Image src={p.cover} alt="" fill sizes="(max-width: 767px) 60vw, 260px" /></span></span>
            ))}
          </div>
          <span className="mk-tile-go" aria-hidden="true"><ArrowUpRight /></span>
        </Link>
      )}

      {cat("e-commerce") && (
        <Link href="/category/e-commerce" className="mk-tile mk-tile-shop">
          <div className="mk-tile-text">
            <span className="mk-tile-count">{count(shop.length)}</span>
            <h3>E-commerce</h3>
          </div>
          <div className="mk-tile-cards" aria-hidden="true">
            {shop.slice(0, 2).map((p) => (
              <span key={p.id} className="mk-window"><i /><span><Image src={p.cover} alt="" fill sizes="(max-width: 767px) 60vw, 260px" /></span></span>
            ))}
          </div>
          <span className="mk-tile-go" aria-hidden="true"><ArrowUpRight /></span>
        </Link>
      )}
    </div>
  );
}
