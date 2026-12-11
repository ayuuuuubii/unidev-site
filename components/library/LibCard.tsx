import Link from "next/link";
import { Blocks, Code2, Library as LibraryIcon } from "lucide-react";
import { FRAMEWORK_LABEL, TYPE_LABEL, type Card } from "@/lib/library/data";
import { previewDoc } from "@/lib/library/preview";

/**
 * One resource in a grid or list: a live preview for HTML/CSS components (sandboxed, no scripts except Tailwind's
 * CDN), otherwise a quiet tile naming the framework. Title, author, framework, tags and the license underneath.
 */
/** owner/repo when the resource lives on GitHub: its social image stands in for a preview. */
function githubRepo(url: string | null) {
  const m = url?.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
  return m ? `${m[1]}/${m[2]}` : null;
}

export function LibCard({ item, view = "grid" }: { item: Card; view?: "grid" | "list" }) {
  const href = `/library/r/${item.slug}`;
  const fw = item.framework ? FRAMEWORK_LABEL[item.framework] ?? item.framework : null;
  const live = Boolean(item.renderable && item.preview?.html);
  const repo = live ? null : githubRepo(item.github_url ?? null) ?? githubRepo(item.website_url);
  return (
    <article className={`lib-card is-${view}`}>
      <Link href={href} className={`lib-card-media${live ? " is-live" : ""}`} aria-label={`Open ${item.title}`} tabIndex={-1}>
        {live && item.preview?.html ? (
          <iframe
            title={`Preview of ${item.title}`}
            sandbox={item.tailwind || item.tw4 ? "allow-scripts" : ""}
            loading="lazy"
            srcDoc={previewDoc({ html: item.preview.html, css: item.preview.css, tailwind: item.tailwind, tw4: item.tw4, full: item.full, scale: item.full ? 0.5 : 0.8 })}
            tabIndex={-1}
            aria-hidden="true"
          />
        ) : repo ? (
          <span className="lib-card-shot" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- remote GitHub social image, sized by CSS */}
            <img src={`https://opengraph.githubassets.com/1/${repo}`} alt="" loading="lazy" decoding="async" />
            <small>Kit · on GitHub</small>
          </span>
        ) : (
          <span className="lib-card-tile" aria-hidden="true">
            {item.type === "registry" ? <LibraryIcon /> : item.type === "block" ? <Blocks /> : <Code2 />}
            <b>{item.title}</b>
            <small>{fw ?? TYPE_LABEL[item.type] ?? item.type}</small>
          </span>
        )}
      </Link>
      <div className="lib-card-body">
        <Link href={href} className="lib-card-title">{item.title}</Link>
        <p className="lib-card-meta">
          {item.author ? <span>by {item.author}</span> : null}
          {fw ? <span>{fw}</span> : null}
          <span>{TYPE_LABEL[item.type] ?? item.type}</span>
        </p>
        {view === "list" && item.description ? <p className="lib-card-desc">{item.description}</p> : null}
        {item.tags.length > 0 && (
          <ul className="lib-tags" aria-label="Tags">
            {item.tags.slice(0, view === "list" ? 6 : 3).map((t) => <li key={t}>{t}</li>)}
          </ul>
        )}
        <span className="lib-card-license">{item.license ?? "License: see source"}</span>
      </div>
    </article>
  );
}

export function LibGrid({ items, view = "grid" }: { items: Card[]; view?: "grid" | "list" }) {
  return (
    <div className={view === "list" ? "lib-list" : "lib-grid"}>
      {items.map((i) => <LibCard key={i.slug} item={i} view={view} />)}
    </div>
  );
}
