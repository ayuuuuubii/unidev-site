import "server-only";
import { getCategories, getProducts } from "@/lib/market";
import type { CartProduct } from "@/components/market/CartView";

/** The slim product list the cart and checkout need in the browser. */
export async function cartProducts(): Promise<CartProduct[]> {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const name = new Map(categories.map((c) => [c.slug, c.name]));
  return products.map((p) => ({
    id: p.id, slug: p.slug, title: p.title, price_cents: p.price_cents, currency: p.currency,
    cover: p.cover, kind: p.kind, formats: p.formats, category: name.get(p.category_slug) ?? "",
  }));
}
