import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { after, connection } from "next/server";
import { notFound } from "next/navigation";
import { BookOpen, Code2, ExternalLink } from "lucide-react";
import { categoryBySlug, FRAMEWORK_LABEL, getOverview, getResource, trackView, TYPE_LABEL } from "@/lib/library/data";
import { highlight } from "@/lib/library/highlight";
import { CodeTabs, CollectionButton, CopyButton, FavoriteButton, Playground } from "@/components/library/client";
import { LibGrid } from "@/components/library/LibCard";
import { LibHead } from "@/components/library/Head";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const d = await getResource(slug);
  if (!d) return {};
  const r = d.resource;
  return { title: `${r.title} · ${FRAMEWORK_LABEL[r.framework ?? ""] ?? TYPE_LABEL[r.resource_type] ?? "Library"}`, description: r.description ?? `${r.title}, ${r.license ?? "open-source"} from ${d.source.name}.` };
}

export default function ResourcePage(props: P) {
  return (
    <Suspense fallback={<div className="mk-wrap lib-skel lib-skel-detail" aria-busy="true" />}>
      <Body {...props} />
    </Suspense>
  );
}

const OPEN = new Set(["MIT", "ISC", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "CC0-1.0", "Unlicense", "OFL-1.1", "MPL-2.0"]);

async function Body({ params }: P) {
  const { slug } = await params;
  const [d, o] = await Promise.all([getResource(slug), getOverview()]);
  if (!d) notFound();
  await connection();
  after(() => trackView(slug));
  const r = d.resource;
  const cat = categoryBySlug(o, r.category);
  const sub = r.subcategory ? categoryBySlug(o, r.subcategory) : null;
  const html = d.files.find((f) => f.kind === "html" && !f.path.includes("dark"))?.content ?? "";
  const darkHtml = d.files.find((f) => f.kind === "html" && f.path.includes("dark"))?.content;
  const css = d.files.find((f) => f.kind === "css")?.content ?? "";
  const files = await Promise.all(d.files.map(async (f) => ({ ...f, html: await highlight(f.content, f.kind) })));
  const downloadable = OPEN.has(r.license ?? "");
  const tailwind = Boolean(r.meta?.tailwind);
  const tw4 = Boolean(r.meta?.tw4);
  const fw = r.framework ? FRAMEWORK_LABEL[r.framework] ?? r.framework : null;
  const crumbs = [{ href: "/library", label: "Library" }];
  if (cat) crumbs.push({ href: `/library/${cat.slug}`, label: cat.name });
  if (sub && cat) crumbs.push({ href: `/library/${cat.slug}/${sub.slug}`, label: sub.name });

  return (
    <>
      <LibHead crumbs={[...crumbs, { label: r.title }]} title={r.title} lead={r.description ?? undefined}>
        <div className="lib-facts">
          {fw && <span className="mk-chip mk-chip-line">{fw}</span>}
          <span className="mk-chip mk-chip-line">{TYPE_LABEL[r.resource_type] ?? r.resource_type}</span>
          <span className="mk-chip mk-chip-lime">{r.license ?? "License: see source"}</span>
          {r.author && <span className="lib-muted">by {r.author_url ? <a className="mk-link" href={r.author_url} target="_blank" rel="noopener noreferrer">{r.author}</a> : r.author}</span>}
        </div>
        <div className="lib-row">
          <FavoriteButton kind="resource" item={r.slug} />
          <CollectionButton kind="resource" item={r.slug} />
          {r.github_url && <a className="lib-mini" href={r.github_url} target="_blank" rel="noopener noreferrer"><Code2 aria-hidden="true" /> Source</a>}
          {r.documentation_url && <a className="lib-mini" href={r.documentation_url} target="_blank" rel="noopener noreferrer"><BookOpen aria-hidden="true" /> Docs</a>}
          {r.preview_url && <a className="lib-mini" href={r.preview_url} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" /> Live demo</a>}
          {r.website_url && <a className="lib-mini" href={r.website_url} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" /> Website</a>}
        </div>
      </LibHead>

      <div className="mk-wrap lib-detail">
        {r.renderable && html ? (
          <Playground html={html} css={css} tailwind={tailwind} tw4={tw4} full={Boolean(r.meta?.full)} darkHtml={darkHtml} title={r.title} />
        ) : r.preview_url ? (
          <p className="lib-note">This item renders with its own framework. Open the <a className="mk-link" href={r.preview_url} target="_blank" rel="noopener noreferrer">live demo</a> to see it running.</p>
        ) : null}

        {r.install_command && (
          <section className="lib-block" aria-labelledby="lib-install">
            <h2 id="lib-install" className="lib-sub">Install</h2>
            <div className="lib-cmd"><code>{r.install_command}</code><CopyButton text={r.install_command} /></div>
          </section>
        )}

        {files.length > 0 && (
          <section className="lib-block" aria-labelledby="lib-code">
            <h2 id="lib-code" className="lib-sub">Code</h2>
            <CodeTabs files={files} downloadable={downloadable} />
          </section>
        )}

        <section className="lib-block lib-attrib" aria-labelledby="lib-lic">
          <h2 id="lib-lic" className="lib-sub">License and attribution</h2>
          <p>{r.attribution ?? d.source.attribution ?? `From ${d.source.name}.`}</p>
          <p className="lib-muted">
            License: {r.license ?? "not stated by the source, check it before use"}.{" "}
            Source: <a className="mk-link" href={d.source.url} target="_blank" rel="noopener noreferrer">{d.source.name}</a>.
            {r.tags.length > 0 && <> Tags: {r.tags.slice(0, 10).join(", ")}.</>}
          </p>
        </section>

        {d.related.length > 0 && (
          <section className="lib-block" aria-labelledby="lib-rel">
            <div className="lib-section-head">
              <h2 id="lib-rel" className="mk-h3">Related</h2>
              {sub && cat && <Link className="mk-link" href={`/library/${cat.slug}/${sub.slug}`}>More {sub.name.toLowerCase()}</Link>}
            </div>
            <LibGrid items={d.related} />
          </section>
        )}
      </div>
    </>
  );
}
