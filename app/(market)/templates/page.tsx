import type { Metadata } from "next";
import { Listing } from "@/components/market/Listing";
import { getCategories, getProducts } from "@/lib/market";

export const metadata: Metadata = { title: "All templates", description: "Every website template, dashboard and mobile app design on unidev.online." };

export default async function AllTemplates() {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  return (
    <Listing
      title="All templates"
      lead="Website templates, dashboards and mobile app designs. Open any demo before you buy, then download the ZIP from your account."
      current="/templates"
      categories={categories}
      all={products}
      products={products}
    />
  );
}
