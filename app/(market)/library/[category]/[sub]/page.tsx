import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categoryBySlug, getOverview, subcategoriesOf } from "@/lib/library/data";
import { Browse, BrowseSkeleton, readQuery } from "@/components/library/Browse";
import { LibHead } from "@/components/library/Head";

type P = { params: Promise<{ category: string; sub: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateStaticParams() {
  const o = await getOverview();
  return o.categories.filter((c) => c.parent && c.count > 0).map((c) => ({ category: c.parent!, sub: c.slug }));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { sub } = await params;
  const c = categoryBySlug(await getOverview(), sub);
  return c ? { title: `${c.name} · Library`, description: `Open-source ${c.name.toLowerCase()} with live previews, code and licenses.` } : {};
}

export default function SubcategoryPage(props: P) {
  return (
    <Suspense fallback={<div className="mk-wrap"><BrowseSkeleton /></div>}>
      <Body {...props} />
    </Suspense>
  );
}

async function Body({ params, searchParams }: P) {
  const [{ category, sub }, sp, o] = await Promise.all([params, searchParams, getOverview()]);
  const parent = categoryBySlug(o, category);
  const c = categoryBySlug(o, sub);
  if (!parent || !c || c.parent !== parent.slug) notFound();
  const siblings = subcategoriesOf(o, parent.slug);
  return (
    <>
      <LibHead crumbs={[{ href: "/library", label: "Library" }, { href: `/library/${parent.slug}`, label: parent.name }, { label: c.name }]} title={c.name} lead={`${c.count.toLocaleString("en")} items`}>
        <nav className="lib-subs" aria-label="Subcategories">
          {siblings.map((s) => <Link key={s.slug} href={`/library/${parent.slug}/${s.slug}`} aria-current={s.slug === c.slug ? "page" : undefined}>{s.name} <small>{s.count.toLocaleString("en")}</small></Link>)}
        </nav>
      </LibHead>
      <div className="mk-wrap">
        <Browse base={`/library/${parent.slug}/${c.slug}`} overview={o} query={readQuery(sp)} category={parent.slug} sub={c.slug} />
      </div>
    </>
  );
}
