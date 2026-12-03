"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/lib/market";
import { money } from "@/lib/format";
import { toneOf } from "@/lib/tones";
import { Phone } from "@/components/market/Phone";
import { BuyNow, OpenDemo } from "@/components/market/Actions";

/** Desktop: one mobile design at a time on a tinted stage, three of its real screens in phones. */
export function StageBand({ products }: { products: Product[] }) {
  const [i, setI] = useState(0);
  const p = products[i];
  if (!p) return null;
  const shots = [p.gallery[0], p.cover, p.gallery[1]].filter(Boolean) as string[];
  return (
    <div className="mk-stage" style={{ ["--tone" as string]: toneOf(p.slug) }}>
      <div className="mk-stage-copy">
        <div className="mk-stage-tabs" role="group" aria-label="Choose an app design">
          {products.map((x, n) => (
            <button key={x.id} type="button" aria-pressed={n === i} onClick={() => setI(n)}>
              {x.title.split(" ")[0]}
            </button>
          ))}
        </div>
        <h2 className="mk-h2">{p.title}</h2>
        <p className="mk-lead">{p.description}</p>
        <div className="mk-stage-price">
          <span className="mk-price" style={{ fontSize: 30, fontFamily: "var(--mk-display)" }}>{money(p.price_cents, p.currency)}</span>
          <BuyNow slug={p.slug} free={p.is_free} className="mk-btn mk-btn-ink mk-btn-lg" />
          <OpenDemo href={p.demo_url} className="mk-btn mk-btn-white mk-btn-lg" />
        </div>
        <Link className="mk-link" href={`/product/${p.slug}`}>
          See every screen <ArrowRight aria-hidden="true" style={{ width: 16, height: 16, verticalAlign: "-3px" }} />
        </Link>
      </div>
      <div className="mk-stage-phones" key={p.id}>
        {shots.map((s, n) => (
          <Phone key={s} src={s} alt={`${p.title}, screen ${n + 1}`} sizes="260px" />
        ))}
      </div>
    </div>
  );
}
