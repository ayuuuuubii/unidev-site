import type { Metadata } from "next";
import { Listing } from "@/components/market/Listing";
import { getCategories, getProducts } from "@/lib/market";

export const metadata: Metadata = { title: "Free templates", description: "Free website templates and dashboards from unidev.online." };

export default async function Freebies() {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  return (
    <Listing
      title="Freebies"
      lead="Free to download and use in your projects. Sign in to get them, and they stay in your account like any purchase."
      current="/freebies"
      categories={categories}
      all={products}
      products={products.filter((p) => p.is_free)}
    />
  );
}
