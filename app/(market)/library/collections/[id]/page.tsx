import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase/server";
import { collectionGet, getOverview } from "@/lib/library/data";
import { curatedBySlug } from "@/lib/library/curated";
import { CollectionActions } from "@/components/library/client";
import { LibGrid } from "@/components/library/LibCard";
import { LibHead } from "@/components/library/Head";
import { Browse, BrowseSkeleton, readQuery } from "@/components/library/Browse";

type P = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params;
  const c = curatedBySlug(id);
  return c ? { title: `${c.name} · Collections`, description: c.description } : { title: "Collection · Library", robots: { index: false } };
}

export default function CollectionPage(props: P) {
  return (
    <Suspense fallback={<div className="mk-wrap"><BrowseSkeleton /></div>}>
      <Body {...props} />
    </Suspense>
  );
}

async function Body({ params, searchParams }: P) {
  const { id } = await params;
  const curated = curatedBySlug(id);
  const crumbs = [{ href: "/library", label: "Library" }, { href: "/library/collections", label: "Collections" }];
  if (curated) {
    const [sp, o] = await Promise.all([searchParams, getOverview()]);
    const q = curated.query;
    const query = readQuery(sp);
    return (
      <>
        <LibHead crumbs={[...crumbs, { label: curated.name }]} title={curated.name} lead={curated.description} />
        <div className="mk-wrap">
          <Browse base={`/library/collections/${curated.slug}`} overview={o} query={{ ...query, q: query.q ?? q.q, framework: query.framework ?? q.framework, type: query.type ?? q.type, sort: query.sort ?? q.sort }} category={q.category} sub={q.sub} />
        </div>
      </>
    );
  }
  if (!UUID.test(id)) notFound();
  const user = await currentUser();
  if (!user) redirect(`/login?next=/library/collections/${id}`);
  const c = await collectionGet(user.id, id);
  if (!c) notFound();
  return (
    <>
      <LibHead crumbs={[...crumbs, { label: c.name }]} title={c.name} lead={c.description ?? undefined}>
        <CollectionActions id={c.id} name={c.name} description={c.description} />
      </LibHead>
      <div className="mk-wrap">
        {c.resources.length ? <LibGrid items={c.resources} /> : null}
        {c.items.length > 0 && (
          <section className="lib-section">
            <h2 className="mk-h3">Icons, fonts and colors</h2>
            <ul className="lib-chips">
              {c.items.map((i) => (
                <li key={`${i.kind}:${i.item}`}><Link href={i.kind === "icon" ? `/library/icons?q=${encodeURIComponent(i.item.split(":")[1] ?? i.item)}&set=${encodeURIComponent(i.item.split(":")[0] ?? "")}` : `/library/${i.kind}s?q=${encodeURIComponent(i.item)}`}>{i.kind}: {i.item}</Link></li>
              ))}
            </ul>
          </section>
        )}
        {!c.resources.length && !c.items.length && <div className="mk-empty"><h3>This collection is empty</h3><p>Use Collect on any component, icon, font or color.</p><Link className="mk-btn mk-btn-ink" href="/library">Browse the library</Link></div>}
      </div>
    </>
  );
}
