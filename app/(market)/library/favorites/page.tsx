import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Heart } from "lucide-react";
import { currentUser } from "@/lib/supabase/server";
import { favoritesOf } from "@/lib/library/data";
import { LibGrid } from "@/components/library/LibCard";
import { LibHead, LibNav } from "@/components/library/Head";

export const metadata: Metadata = { title: "Saved · Library", robots: { index: false } };

export default function FavoritesPage() {
  return (
    <>
      <LibHead loop="favorites" crumbs={[{ href: "/library", label: "Library" }, { label: "Saved" }]} title="Saved">
        <LibNav active="favorites" />
      </LibHead>
      <div className="mk-wrap">
        <Suspense fallback={<div className="lib-skel lib-skel-card" aria-busy="true" />}><Body /></Suspense>
      </div>
    </>
  );
}

async function Body() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/library/favorites");
  const f = await favoritesOf(user.id);
  const by = (k: string) => f.items.filter((i) => i.kind === k).map((i) => i.item);
  const icons = by("icon"), fonts = by("font"), colors = by("color");
  if (!f.resources.length && !f.items.length) {
    return <div className="mk-empty"><Heart aria-hidden="true" /><h3>Nothing saved yet</h3><p>Tap Save on any component, icon, font or color to keep it here.</p><Link className="mk-btn mk-btn-ink" href="/library">Browse the library</Link></div>;
  }
  return (
    <>
      {f.resources.length > 0 && <section className="lib-section"><h2 className="mk-h3">Components</h2><LibGrid items={f.resources} /></section>}
      {icons.length > 0 && <section className="lib-section"><h2 className="mk-h3">Icons</h2><ul className="lib-chips">{icons.map((i) => <li key={i}><Link href={`/library/icons?q=${encodeURIComponent(i.split(":")[1] ?? i)}&set=${encodeURIComponent(i.split(":")[0] ?? "")}`}>{i}</Link></li>)}</ul></section>}
      {fonts.length > 0 && <section className="lib-section"><h2 className="mk-h3">Fonts</h2><ul className="lib-chips">{fonts.map((i) => <li key={i}><Link href={`/library/fonts?q=${encodeURIComponent(i)}`}>{i}</Link></li>)}</ul></section>}
      {colors.length > 0 && <section className="lib-section"><h2 className="mk-h3">Colors</h2><ul className="lib-chips">{colors.map((i) => <li key={i}><Link href={`/library/colors?q=${encodeURIComponent(i)}`}>{i}</Link></li>)}</ul></section>}
    </>
  );
}
