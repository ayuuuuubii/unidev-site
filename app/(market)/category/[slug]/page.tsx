import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing } from "@/components/market/Listing";
import { getCategories, getProducts } from "@/lib/market";

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCategories()).find((x) => x.slug === slug);
  return c ? { title: `${c.name} templates`, description: c.summary } : {};
}

export default function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="mk-wrap mk-skel" aria-busy="true" />}>
      <CategoryBody params={params} />
    </Suspense>
  );
}

async function CategoryBody({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  const c = categories.find((x) => x.slug === slug);
  if (!c) notFound();
  return (
    <Listing
      title={c.name}
      lead={c.summary}
      current={`/category/${c.slug}`}
      categories={categories}
      all={products}
      products={products.filter((p) => p.category_slug === c.slug)}
    />
  );
}
