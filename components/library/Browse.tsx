import Link from "next/link";
import { ChevronLeft, ChevronRight, LayoutGrid, List, SearchX } from "lucide-react";
import { FRAMEWORK_LABEL, PAGE_SIZE, searchResources, TYPE_LABEL, type Overview } from "@/lib/library/data";
import { LibGrid } from "./LibCard";

export type BrowseQuery = { q?: string; framework?: string; type?: string; license?: string; sort?: string; page?: string; view?: string };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 100) || undefined;
export function readQuery(sp: Record<string, string | string[] | undefined>): BrowseQuery {
  return { q: one(sp.q), framework: one(sp.framework), type: one(sp.type), license: one(sp.license), sort: one(sp.sort), page: one(sp.page), view: one(sp.view) };
}

function hrefWith(base: string, q: BrowseQuery, patch: Partial<BrowseQuery>) {
  const next = { ...q, ...patch };
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(next)) if (v) s.set(k, v);
  const str = s.toString();
  return str ? `${base}?${str}` : base;
}

/**
 * Filters (a plain GET form, so every state is a shareable URL), the results grid or list, and pagination.
 * Only one page of results is ever loaded; counts come from the database.
 */
export async function Browse({ base, overview, query, category, sub }: { base: string; overview: Overview; query: BrowseQuery; category?: string; sub?: string }) {
  const page = Math.max(1, Math.min(400, Number(query.page) || 1));
  const view = query.view === "list" ? "list" : "grid";
  const sort = ["recent", "popular", "title", "relevance"].includes(query.sort ?? "") ? query.sort : undefined;
  const res = await searchResources({ q: query.q, category, sub, framework: query.framework, type: query.type, license: query.license, sort, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
  const pages = Math.max(1, Math.ceil(Math.min(res.total, 10_000) / PAGE_SIZE));
  const frameworks = Object.entries(overview.frameworks).sort((a, b) => b[1] - a[1]);
  const filtered = Boolean(query.q || query.framework || query.type || query.license);

  return (
    <div className="lib-browse">
      <form className="lib-filters" action={base} method="get" role="search">
        <label className="lib-search">
          <span className="mk-sr">Search</span>
          <input type="search" name="q" defaultValue={query.q} placeholder="Search components, blocks, libraries…" maxLength={100} />
        </label>
        <label>
          <span>Framework</span>
          <select name="framework" defaultValue={query.framework ?? ""}>
            <option value="">All</option>
            {frameworks.map(([f, n]) => <option key={f} value={f}>{FRAMEWORK_LABEL[f] ?? f} ({n.toLocaleString("en")})</option>)}
          </select>
        </label>
        <label>
          <span>Type</span>
          <select name="type" defaultValue={query.type ?? ""}>
            <option value="">All</option>
            {Object.entries(TYPE_LABEL).slice(0, 3).map(([t, l]) => <option key={t} value={t}>{l}</option>)}
          </select>
        </label>
        <label>
          <span>License</span>
          <select name="license" defaultValue={query.license ?? ""}>
            <option value="">Any</option>
            <option value="MIT">MIT</option>
          </select>
        </label>
        <label>
          <span>Sort</span>
          <select name="sort" defaultValue={sort ?? ""}>
            <option value="">{query.q ? "Best match" : "Newest"}</option>
            <option value="recent">Newest</option>
            <option value="popular">Most liked</option>
            <option value="title">A to Z</option>
          </select>
        </label>
        {view === "list" && <input type="hidden" name="view" value="list" />}
        <button className="mk-btn mk-btn-ink mk-btn-sm" type="submit">Apply</button>
      </form>

      <div className="lib-bar">
        <p aria-live="polite">
          <b>{res.capped ? "10,000+" : res.total.toLocaleString("en")}</b> {res.total === 1 ? "result" : "results"}
          {filtered && <> · <Link href={base} className="mk-link">Clear filters</Link></>}
        </p>
        <div className="lib-views" role="group" aria-label="View">
          <Link href={hrefWith(base, query, { view: undefined, page: undefined })} aria-current={view === "grid" ? "true" : undefined} aria-label="Grid view"><LayoutGrid aria-hidden="true" /></Link>
          <Link href={hrefWith(base, query, { view: "list", page: undefined })} aria-current={view === "list" ? "true" : undefined} aria-label="List view"><List aria-hidden="true" /></Link>
        </div>
      </div>

      {res.items.length ? (
        <LibGrid items={res.items} view={view} />
      ) : (
        <div className="mk-empty">
          <SearchX aria-hidden="true" />
          <h3>Nothing matches yet</h3>
          <p>Try fewer words or another framework. New resources are added on every sync.</p>
          <Link className="mk-btn mk-btn-ink" href={base}>Clear filters</Link>
        </div>
      )}

      {pages > 1 && (
        <nav className="lib-pager" aria-label="Pages">
          {page > 1 ? <Link href={hrefWith(base, query, { page: page > 2 ? String(page - 1) : undefined })} rel="prev"><ChevronLeft aria-hidden="true" /> Previous</Link> : <span />}
          <span>Page {page} of {pages.toLocaleString("en")}</span>
          {page < pages ? <Link href={hrefWith(base, query, { page: String(page + 1) })} rel="next">Next <ChevronRight aria-hidden="true" /></Link> : <span />}
        </nav>
      )}
    </div>
  );
}

export function BrowseSkeleton() {
  return (
    <div className="lib-browse" aria-busy="true" aria-label="Loading">
      <div className="lib-skel lib-skel-bar" />
      <div className="lib-grid">{Array.from({ length: 8 }, (_, i) => <div key={i} className="lib-skel lib-skel-card" />)}</div>
    </div>
  );
}
