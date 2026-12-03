"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Check, Download, Heart, ShoppingBag } from "lucide-react";
import { useMarket } from "@/components/market/Providers";

/** "Open demo" and "Buy now" (or "Get it free") for a product. Buy now puts it in the cart and goes to checkout. */
export function BuyNow({ slug, free, className = "mk-btn mk-btn-ink", label }: { slug: string; free: boolean; className?: string; label?: string }) {
  const { add } = useMarket();
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        add(slug);
        router.push("/checkout");
      }}
    >
      {free ? <Download aria-hidden="true" /> : null}
      {label ?? (free ? "Get it free" : "Buy now")}
    </button>
  );
}

export function OpenDemo({ href, className = "mk-btn mk-btn-line", label = "Open demo" }: { href: string | null; className?: string; label?: string }) {
  if (!href) return null;
  return (
    <a className={className} href={href} target="_blank" rel="noopener">
      {label}
      <ArrowUpRight aria-hidden="true" />
    </a>
  );
}

export function AddToCart({ slug, title, className = "mk-btn mk-btn-line" }: { slug: string; title: string; className?: string }) {
  const { add, has, toast } = useMarket();
  const inCart = has(slug);
  if (inCart) {
    return (
      <Link className={className} href="/cart">
        <Check aria-hidden="true" />
        In your cart
      </Link>
    );
  }
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        add(slug);
        toast({ text: `${title} added to your cart`, href: "/cart", action: "View cart" });
      }}
    >
      <ShoppingBag aria-hidden="true" />
      Add to cart
    </button>
  );
}

/** Save to wishlist. Signed-out visitors are sent to sign in, then back. */
export function HeartButton({ productId, title, className = "mk-heart" }: { productId: string; title: string; className?: string }) {
  const { saved, toggleSaved, toast } = useMarket();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const on = saved.has(productId);
  return (
    <button
      type="button"
      className={className}
      aria-pressed={on}
      aria-label={on ? `Remove ${title} from your wishlist` : `Save ${title} to your wishlist`}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const r = await toggleSaved(productId);
          if (r === "signin") router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
          else toast({ text: r === "added" ? "Saved to your wishlist" : "Removed from your wishlist", href: "/account/wishlist", action: "Wishlist" });
        } catch {
          toast({ text: "That did not save. Try again." });
        } finally {
          setBusy(false);
        }
      }}
    >
      <Heart aria-hidden="true" />
    </button>
  );
}
