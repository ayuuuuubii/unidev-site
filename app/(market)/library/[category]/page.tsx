import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categoryBySlug, getOverview, subcategoriesOf } from "@/lib/library/data";
import { Browse, BrowseSkeleton, readQuery } from "@/components/library/Browse";
import { LibHead } from "@/components/library/Head";

type P = { params: Promise<{ category: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateStaticParams() {
  return (await getOverview()).categories.filter((c) => !c.parent).map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { category } = await params;
  const c = categoryBySlug(await getOverview(), category);
  return c ? { title: `${c.name} · Library`, description: `Open-source ${c.name.toLowerCase()} with live previews, code and licenses.` } : {};
}

export default function CategoryPage(props: P) {
  return (
    <Suspense fallback={<div className="mk-wrap"><BrowseSkeleton /></div>}>
      <Body {...props} />
    </Suspense>
  );
}

async function Body({ params, searchParams }: P) {
  const [{ category }, sp, o] = await Promise.all([params, searchParams, getOverview()]);
  const c = categoryBySlug(o, category);
  if (!c || c.parent) notFound();
  const subs = subcategoriesOf(o, c.slug);
  return (
    <>
      <LibHead crumbs={[{ href: "/library", label: "Library" }, { label: c.name }]} title={c.name} lead={`${c.count.toLocaleString("en")} items`}>
        {subs.length > 0 && (
          <nav className="lib-subs" aria-label="Subcategories">
            {subs.map((s) => <Link key={s.slug} href={`/library/${c.slug}/${s.slug}`}>{s.name} <small>{s.count.toLocaleString("en")}</small></Link>)}
          </nav>
        )}
      </LibHead>
      <div className="mk-wrap">
        <Browse base={`/library/${c.slug}`} overview={o} query={readQuery(sp)} category={c.slug} />
      </div>
    </>
  );
}
