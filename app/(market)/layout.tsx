import { Footer } from "@/components/market/Footer";
import { Header } from "@/components/market/Header";
import { MarketProviders } from "@/components/market/Providers";
import { getCategories, getProducts } from "@/lib/market";
import { getSettings, themeCss } from "@/lib/site";
import "../market.css";
import "@/components/market/theme.css";

export default async function MarketLayout({ children }: { children: React.ReactNode }) {
  const [categories, products, { theme, texts }] = await Promise.all([getCategories(), getProducts(), getSettings()]);
  const cats = categories.map((c) => ({ ...c, count: products.filter((p) => p.category_slug === c.slug).length }));
  return (
    <div className="mk">
      <style>{themeCss(theme)}</style>
      <a className="mk-skip" href="#main">Skip to content</a>
      <MarketProviders>
        <Header categories={cats} />
        <main id="main">{children}</main>
        <Footer categories={categories} title={texts.footerTitle} note={texts.footerNote} />
      </MarketProviders>
    </div>
  );
}
