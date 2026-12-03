import { Footer } from "@/components/market/Footer";
import { Header } from "@/components/market/Header";
import { MarketProviders } from "@/components/market/Providers";
import { getCategories, getProducts } from "@/lib/market";
import "../market.css";

export default async function MarketLayout({ children }: { children: React.ReactNode }) {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  const cats = categories.map((c) => ({ ...c, count: products.filter((p) => p.category_slug === c.slug).length }));
  return (
    <div className="mk">
      <a className="mk-skip" href="#main">Skip to content</a>
      <MarketProviders>
        <Header categories={cats} />
        <main id="main">{children}</main>
        <Footer categories={categories} />
      </MarketProviders>
    </div>
  );
}
