import type { Metadata } from "next";
import { CartView } from "@/components/market/CartView";
import { cartProducts } from "@/lib/cart-products";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default async function CartPage() {
  const products = await cartProducts();
  return (
    <>
      <header className="mk-page-head">
        <div className="mk-wrap">
          <h1 className="mk-h1" style={{ fontSize: "clamp(36px, 4vw, 56px)" }}>Your cart</h1>
        </div>
      </header>
      <div className="mk-wrap">
        <CartView products={products} />
      </div>
    </>
  );
}
