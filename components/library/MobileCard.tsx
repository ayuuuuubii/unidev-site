"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ExternalLink, Play, Smartphone, X } from "lucide-react";
import { presetPrompt } from "@/components/studio-app/launch";

export type MobileCardItem = {
  slug: string; title: string; summary: string; section: string; language: string; topic: string; sectionLabel: string; languageLabel: string; kindLabel: string;
  platforms: string[]; stack: string[]; author: string | null; license: string; stars: number | null;
  github_url: string | null; preview_video_url: string | null; live_preview_url: string | null; draft: boolean;
};

const repoOf = (url: string | null) => url?.match(/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/)?.[1] ?? null;

/**
 * One mobile library item. Effects play their looping video while on screen (paused off screen; with reduced
 * motion they wait for hover or focus) and open the live demo in a phone frame. Kits show their GitHub image.
 */
export function MobileCard({ item }: { item: MobileCardItem }) {
  const video = useRef<HTMLVideoElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const repo = item.preview_video_url ? null : repoOf(item.github_url);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const hoverPlay = (on: boolean) => {
    const v = video.current;
    if (!v || !window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (on) v.play().catch(() => {}); else v.pause();
  };

  const tryLive = () => {
    if (!item.live_preview_url) return;
    // On a phone the demo is already phone-sized: open it as its own page.
    if (window.innerWidth < 700) { window.location.href = item.live_preview_url; return; }
    setOpen(true);
    dialog.current?.showModal();
  };
  const close = () => { dialog.current?.close(); };

  return (
    <article className="lib-mcard" onMouseEnter={() => hoverPlay(true)} onMouseLeave={() => hoverPlay(false)}>
      <div className="lib-mcard-media">
        {item.preview_video_url ? (
          <video
            ref={video}
            src={item.preview_video_url}
            poster={item.preview_video_url.replace(/\.mp4$/, "-poster.jpg")}
            muted
            loop
            playsInline
            preload="none"
            aria-label={`${item.title}, looping preview`}
            onFocus={() => hoverPlay(true)}
            onBlur={() => hoverPlay(false)}
          />
        ) : repo ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote GitHub social image, sized by CSS
          <img className="lib-mcard-shot" src={`https://opengraph.githubassets.com/1/${repo}`} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="lib-mcard-tile" aria-hidden="true"><Smartphone /></span>
        )}
        {item.draft ? <span className="lib-mcard-draft">Draft</span> : null}
      </div>
      <div className="lib-mcard-body">
        <h3 className="lib-mcard-title">{item.title}</h3>
        <p className="lib-mcard-summary">{item.summary}</p>
        <ul className="lib-tags" aria-label="Built for">
          <li>{item.languageLabel}</li>
          {item.platforms.map((p) => <li key={p}>{p === "ios" ? "iOS" : "Android"}</li>)}
        </ul>
        <div className="lib-mcard-actions">
          {item.live_preview_url ? (
            <button type="button" className="mk-btn mk-btn-ink lib-mcard-btn" onClick={tryLive}><Play aria-hidden="true" className="lib-i" /> Try it live</button>
          ) : null}
          <a
            className="mk-btn mk-btn-line lib-mcard-btn"
            href="/studio/new"
            onClick={() => presetPrompt(`Use the "${item.title}" ${item.sectionLabel.toLowerCase()} pattern from the uniDev library in my app (${item.languageLabel}).`)}
          >
            Use in my app <ArrowRight aria-hidden="true" className="lib-i" />
          </a>
          {item.github_url ? (
            <a className="lib-mcard-gh" href={item.github_url} target="_blank" rel="noopener noreferrer">Code on GitHub <ExternalLink aria-hidden="true" className="lib-i" /></a>
          ) : null}
        </div>
      </div>
      {item.live_preview_url ? (
        <dialog ref={dialog} className="lib-phone-dialog" aria-label={`${item.title}, live demo`} onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div className="lib-phone">
            {open ? <iframe src={item.live_preview_url} title={`${item.title}, live demo`} /> : null}
          </div>
          <div className="lib-phone-side">
            <b>{item.title}</b>
            <span>Drag, tap and swipe inside the phone. Haptics and native blur only show on a real device.</span>
            <a className="mk-link" href={item.live_preview_url} target="_blank" rel="noopener noreferrer">Open full page</a>
          </div>
          <button type="button" className="lib-phone-close" onClick={close} aria-label="Close the live demo"><X aria-hidden="true" /></button>
        </dialog>
      ) : null}
    </article>
  );
}
