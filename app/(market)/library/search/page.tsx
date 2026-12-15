import { Suspense } from "react";
import type { Metadata } from "next";
import { getOverview } from "@/lib/library/data";
import { Browse, BrowseSkeleton, readQuery } from "@/components/library/Browse";
import { LibHead, LibNav } from "@/components/library/Head";

export const metadata: Metadata = { title: "Search the library", robots: { index: false } };
type P = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function SearchPage(props: P) {
  return (
    <>
      <LibHead loop="search" crumbs={[{ href: "/library", label: "Library" }, { label: "Search" }]} title="Search the library">
        <LibNav active="components" />
      </LibHead>
      <div className="mk-wrap">
        <Suspense fallback={<BrowseSkeleton />}><Body {...props} /></Suspense>
      </div>
    </>
  );
}

async function Body({ searchParams }: P) {
  const [sp, o] = await Promise.all([searchParams, getOverview()]);
  return <Browse base="/library/search" overview={o} query={readQuery(sp)} />;
}
