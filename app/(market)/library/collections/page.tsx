import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@/lib/supabase/server";
import { collectionsOf } from "@/lib/library/data";
import { CURATED } from "@/lib/library/curated";
import { NewCollection } from "@/components/library/client";
import { LibHead, LibNav } from "@/components/library/Head";

export const metadata: Metadata = { title: "Collections · Library", description: "Curated collections of open-source components, templates and assets, and your own private collections." };

export default function CollectionsPage() {
  return (
    <>
      <LibHead loop="collections" crumbs={[{ href: "/library", label: "Library" }, { label: "Collections" }]} title="Collections" lead="Curated sets that grow with every sync, and your own private collections.">
        <LibNav active="collections" />
      </LibHead>
      <div className="mk-wrap">
        <section className="lib-section" aria-labelledby="mine">
          <h2 id="mine" className="mk-h3">Your collections</h2>
          <Suspense fallback={<div className="lib-skel lib-skel-bar" />}><Mine /></Suspense>
        </section>
        <section className="lib-section" aria-labelledby="curated">
          <h2 id="curated" className="mk-h3">Curated</h2>
          <div className="lib-colls">
            {CURATED.map((c) => (
              <Link key={c.slug} href={`/library/collections/${c.slug}`} className="lib-coll is-curated">
                <b>{c.name}</b>
                <p>{c.description}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

async function Mine() {
  const user = await currentUser();
  if (!user) return <p className="lib-muted"><Link className="mk-link" href="/login?next=/library/collections">Sign in</Link> to keep your own collections of components, icons, fonts and colors.</p>;
  const list = await collectionsOf(user.id);
  return (
    <>
      <NewCollection />
      {list.length ? (
        <div className="lib-colls">
          {list.map((c) => (
            <Link key={c.id} href={`/library/collections/${c.id}`} className="lib-coll">
              <b>{c.name}</b>
              {c.description && <p>{c.description}</p>}
              <small>{c.count} {c.count === 1 ? "item" : "items"}</small>
            </Link>
          ))}
        </div>
      ) : <p className="lib-muted">No collections yet. Create one here, or use Collect on any item.</p>}
    </>
  );
}
