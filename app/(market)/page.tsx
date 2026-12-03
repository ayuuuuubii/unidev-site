import type { Data } from "@puckeditor/core";
import { Render } from "@puckeditor/core";
import { getCategories, getProducts } from "@/lib/market";
import { getPage, getSettings } from "@/lib/site";
import { blocks, DEFAULT_HOME } from "@/lib/blocks";

/**
 * The home page is built from page-builder blocks. Until a "home" page is published in /admin/pages, it shows the
 * default layout (hero, 3D phones, categories, featured, latest, free, why).
 */
export default async function Home() {
  const [categories, products, { texts }, page] = await Promise.all([getCategories(), getProducts(), getSettings(), getPage("home")]);
  const data = page?.kind === "blocks" && page.data ? (page.data as Data) : DEFAULT_HOME;
  return <Render config={blocks} data={data} metadata={{ products, categories, texts }} />;
}
