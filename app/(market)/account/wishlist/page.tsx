import { Heart } from "lucide-react";
import { Empty, Title } from "@/components/market/AccountBits";
import { ProductCard } from "@/components/market/ProductCard";
import { getCategories, getProducts } from "@/lib/market";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata = { title: "Wishlist" };

export default async function Wishlist() {
  const supabase = await supabaseServer();
  const [{ data }, products, categories] = await Promise.all([supabase.from("wishlist").select("product_id"), getProducts(), getCategories()]);
  const ids = new Set((data ?? []).map((r) => r.product_id as string));
  const saved = products.filter((p) => ids.has(p.id));
  const name = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? "";
  return (
    <>
      <Title title="Wishlist" sub="Products you saved with the heart button." />
      {saved.length === 0 ? (
        <Empty icon={<Heart aria-hidden="true" />} title="Your wishlist is empty" text="Tap the heart on any product to keep it here for later." href="/templates" action="Explore templates" />
      ) : (
        <div className="mk-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}>
          {saved.map((p) => <ProductCard key={p.id} product={p} categoryName={name(p.category_slug)} />)}
        </div>
      )}
    </>
  );
}
