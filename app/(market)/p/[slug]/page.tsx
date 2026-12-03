import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Data } from "@puckeditor/core";
import { Render } from "@puckeditor/core";
import { getCategories, getProducts } from "@/lib/market";
import { getPage, getSettings } from "@/lib/site";
import { blocks } from "@/lib/blocks";

// Pages made with the page builder in /admin/pages, at /p/<slug>, inside the site's header and footer.
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = await getPage((await params).slug);
  return page ? { title: page.title } : {};
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <Suspense fallback={<div className="mk-skel" aria-busy="true" />}><BuilderPage params={params} /></Suspense>;
}

async function BuilderPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page || page.kind !== "blocks" || !page.data) notFound();
  const [categories, products, { texts }] = await Promise.all([getCategories(), getProducts(), getSettings()]);
  return <Render config={blocks} data={page.data as Data} metadata={{ products, categories, texts }} />;
}
