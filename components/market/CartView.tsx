"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { useMarket } from "@/components/market/Providers";
import { formatList, money, type Format } from "@/lib/format";

export type CartProduct = {
  id: string;
  slug: string;
  title: string;
  price_cents: number;
  currency: string;
  cover: string;
  kind: "mobile" | "web" | "dashboard";
  formats: Format[];
  category: string;
};

/** The cart items that still exist in the catalogue (a removed product silently drops out). */
export function useCartItems(products: CartProduct[]) {
  const { cart } = useMarket();
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const items = cart.map((s) => bySlug.get(s)).filter((p): p is CartProduct => Boolean(p));
  const total = items.reduce((n, p) => n + p.price_cents, 0);
  return { items, total, currency: items[0]?.currency ?? "usd" };
}

export function CartLines({ items, removable = true }: { items: CartProduct[]; removable?: boolean }) {
  const { remove, toast } = useMarket();
  return (
    <ul className="mk-lines">
      {items.map((p) => (
        <li key={p.id} className="mk-line">
          <Link href={`/product/${p.slug}`} className={`mk-line-thumb${p.kind === "mobile" ? " is-mobile" : ""}`} tabIndex={-1} aria-hidden="true">
            <Image src={p.cover} alt="" fill sizes="112px" />
          </Link>
          <div style={{ display: "grid", gap: 4 }}>
            <h3><Link href={`/product/${p.slug}`} style={{ color: "inherit", textDecoration: "none" }}>{p.title}</Link></h3>
            <span style={{ color: "var(--mk-ink-3)", fontSize: 14 }}>{p.category} · {formatList(p.formats)} · Lifetime license</span>
          </div>
          <div className="mk-line-side">
            <strong>{money(p.price_cents, p.currency)}</strong>
            {removable && (
              <button
                type="button"
                className="mk-btn mk-btn-ghost mk-btn-sm"
                onClick={() => {
                  remove(p.slug);
                  toast({ text: `${p.title} removed from your cart` });
                }}
                aria-label={`Remove ${p.title}`}
              >
                <Trash2 aria-hidden="true" /> Remove
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function CartView({ products }: { products: CartProduct[] }) {
  const { items, total, currency } = useCartItems(products);
  if (items.length === 0) {
    return (
      <div className="mk-empty">
        <ShoppingBag aria-hidden="true" />
        <h3>Your cart is empty</h3>
        <p>Add a template or an app design, then come back here to check out.</p>
        <Link className="mk-btn mk-btn-ink" href="/templates">Explore templates <ArrowRight aria-hidden="true" /></Link>
      </div>
    );
  }
  return (
    <div className="mk-cart">
      <CartLines items={items} />
      <aside className="mk-summary" aria-label="Order summary">
        <h2>Summary</h2>
        <div className="mk-sum-row"><span>{items.length} {items.length === 1 ? "item" : "items"}</span><span>{money(total, currency)}</span></div>
        <div className="mk-sum-row"><span>Sales tax or VAT</span><span>At checkout</span></div>
        <div className="mk-sum-row is-total"><span>Subtotal</span><span>{money(total, currency)}</span></div>
        <Link className="mk-btn mk-btn-lime mk-btn-lg mk-btn-block" href="/checkout">
          {total === 0 ? "Get it free" : "Checkout"} <ArrowRight aria-hidden="true" />
        </Link>
        <p style={{ color: "var(--mk-ink-3)", fontSize: 13 }}>One-time payment. No subscription. Files stay in your account.</p>
      </aside>
    </div>
  );
}
