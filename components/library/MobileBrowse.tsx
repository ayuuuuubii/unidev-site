"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { MobileCard, type MobileCardItem } from "./MobileCard";

type Chapter = { id: string; label: string; line: string };
type Lang = { id: string; label: string };

/**
 * The mobile library, in four chapters (Transitions, Motion, UI, UX), with a search box and a language filter.
 * Languages without items yet are shown as "soon" so the plan is visible.
 */
export function MobileBrowse({ items, chapters, languages }: { items: MobileCardItem[]; chapters: readonly Chapter[]; languages: readonly Lang[] }) {
  const [q, setQ] = useState("");
  const [lang, setLang] = useState("");
  const query = q.trim().toLowerCase();
  const shown = useMemo(
    () =>
      items.filter(
        (i) =>
          (!lang || i.language === lang) &&
          (!query || [i.title, i.summary, i.topic, i.kindLabel, ...i.stack].join(" ").toLowerCase().includes(query)),
      ),
    [items, lang, query],
  );
  const count = (id: string) => items.filter((i) => i.language === id).length;

  return (
    <div className="mk-wrap lib-mb">
      <div className="lib-mb-bar">
        <label className="lib-mb-search">
          <Search aria-hidden="true" />
          <span className="mk-sr">Search the mobile library</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try “tab bar”, “swipe”, “paywall”…" maxLength={80} />
        </label>
        <div className="lib-mb-langs" role="group" aria-label="Language">
          <button type="button" aria-pressed={!lang} onClick={() => setLang("")}>Every language</button>
          {languages.map((l) =>
            count(l.id) > 0 ? (
              <button key={l.id} type="button" aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>
                {l.label} <small>{count(l.id)}</small>
              </button>
            ) : (
              <span key={l.id} className="lib-soon" title="Coming soon">{l.label} <small>soon</small></span>
            ),
          )}
        </div>
        <nav className="lib-mb-jump" aria-label="Chapters">
          {chapters.map((c, n) => (
            <a key={c.id} href={`#m-${c.id}`}><b>{String(n + 1).padStart(2, "0")}</b> {c.label} <small>{shown.filter((i) => i.section === c.id).length}</small></a>
          ))}
        </nav>
      </div>

      {shown.length === 0 ? (
        <p className="lib-mb-empty" role="status">Nothing matches “{q}” yet. New items are added every week.</p>
      ) : (
        chapters.map((c, n) => {
          const list = shown.filter((i) => i.section === c.id);
          if (query && list.length === 0) return null;
          return (
            <section key={c.id} id={`m-${c.id}`} className="lib-ch" aria-labelledby={`m-${c.id}-t`}>
              <header className="lib-ch-head">
                <span className="lib-ch-num" aria-hidden="true">{String(n + 1).padStart(2, "0")}</span>
                <div>
                  <h2 id={`m-${c.id}-t`} className="lib-ch-title">{c.label}</h2>
                  <p className="lib-ch-line">{c.line}</p>
                </div>
              </header>
              {list.length ? (
                <div className="lib-mgrid">{list.map((i) => <MobileCard key={i.slug} item={i} />)}</div>
              ) : (
                <p className="lib-ch-soon">More {c.label.toLowerCase()} are on the way.</p>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
