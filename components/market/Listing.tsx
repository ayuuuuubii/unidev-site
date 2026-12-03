import Link from "next/link";
import { ChevronRight, PackageOpen } from "lucide-react";
import type { Category, Product } from "@/lib/market";
import { ProductCard } from "@/components/market/ProductCard";

/** Page head with breadcrumbs and category tabs, then a product grid (or a clear empty state). */
export function Listing({
  title,
  lead,
  current,
  categories,
  all,
  products,
}: {
  title: string;
  lead: string;
  current: string;
  categories: Category[];
  all: Product[];
  products: Product[];
}) {
  const catName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? "";
  const tabs = [
    { href: "/templates", label: "All", count: all.length },
    ...categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name, count: all.filter((p) => p.category_slug === c.slug).length })),
    { href: "/freebies", label: "Freebies", count: all.filter((p) => p.is_free).length },
  ];
  return (
    <>
      <section className="mk-page-head">
        <div className="mk-wrap">
          <nav className="mk-crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight aria-hidden="true" />
            <span aria-current="page">{title}</span>
          </nav>
          <h1 className="mk-h2">{title}</h1>
          <p className="mk-lead">{lead}</p>
          <nav className="mk-tabs" aria-label="Categories">
            {tabs.map((t) => (
              <Link key={t.href} href={t.href} aria-current={t.href === current ? "page" : undefined}>
                {t.label} <small>{t.count}</small>
              </Link>
            ))}
          </nav>
        </div>
      </section>
      <section className="mk-sec" style={{ paddingTop: 8 }}>
        <div className="mk-wrap">
          {products.length > 0 ? (
            <div className="mk-grid">
              {products.map((p, n) => <ProductCard key={p.id} product={p} categoryName={catName(p.category_slug)} priority={n < 4} />)}
            </div>
          ) : (
            <div className="mk-empty">
              <PackageOpen aria-hidden="true" />
              <h3>New designs are on the way</h3>
              <p>Nothing here yet. In the meantime, browse the rest of the collection.</p>
              <Link className="mk-btn mk-btn-ink" href="/templates">See all templates</Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
