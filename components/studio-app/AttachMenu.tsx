"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { fileToAttachment, REF_APPS, setAttachment, setReference, type Attachment } from "./launch";

/**
 * The "+" of a prompt box: use one of our designs as the reference, or attach a design of your own (a screenshot of
 * any app or site, or a video from which a frame is taken). Files never leave the browser until the customer
 * generates; they are resized to a JPEG first.
 */
export function AttachMenu({ dark = false, up = false }: { dark?: boolean; up?: boolean }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<CSSProperties>({});
  const panel = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!root.current?.contains(t) && !panel.current?.contains(t)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const shut = () => setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    window.addEventListener("resize", shut);
    window.addEventListener("scroll", shut, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("resize", shut);
      window.removeEventListener("scroll", shut);
    };
  }, [open]);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      setAttachment(await fileToAttachment(file));
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not use this file.");
    } finally {
      setBusy(false);
      if (image.current) image.current.value = "";
      if (video.current) video.current.value = "";
    }
  };

  const row = "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[13.5px] font-semibold text-[#0F2A22] hover:bg-[#eef7f2] disabled:opacity-50";
  return (
    <div ref={root} className="relative shrink-0">
      <button
        type="button"
        aria-label="Add a reference: one of our designs, an image or a video"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={(e) => {
          // The menu is drawn over the page (prompt boxes sit in sections that clip their overflow): below the
          // button when there is room, otherwise above it.
          const b = e.currentTarget.getBoundingClientRect();
          const left = Math.max(8, Math.min(b.left, window.innerWidth - 308));
          const below = !up && window.innerHeight - b.bottom > 360;
          setPos(below ? { left, top: b.bottom + 12 } : { left, bottom: window.innerHeight - b.top + 12 });
          setOpen((v) => !v);
        }}
        className={`flex size-[31px] items-center justify-center rounded-full border transition-transform ${open ? "rotate-45" : ""} ${
          dark ? "border-white/25 bg-white/10 text-white hover:bg-white/20" : "border-[#e2e2e2] bg-[#fafafa] text-[#0F2A22] hover:bg-white"
        }`}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      </button>
      {open && createPortal(
        <div ref={panel} role="dialog" aria-label="Add a reference" style={pos} className="fixed z-[120] w-[300px] rounded-2xl border border-[#dcebe3] bg-white p-2 text-left shadow-[0_24px_50px_-20px_rgba(6,40,30,.45)]">
          <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-[#6b8a7d]">Start from one of our designs</p>
          <div className="grid grid-cols-6 gap-1.5 px-1.5 pb-2">
            {REF_APPS.map((a) => (
              <button
                key={a.id}
                type="button"
                title={`${a.name} · ${a.kind}`}
                aria-label={`Use ${a.name} (${a.kind}) as the reference`}
                onClick={() => { setReference(a); setOpen(false); }}
                className="relative aspect-[9/19] overflow-hidden rounded-[7px] bg-[#111] ring-[#0e7c61] ring-offset-1 hover:ring-2 focus-visible:ring-2"
              >
                <Image src={`/previews/${a.slug}/cover.webp`} alt="" fill sizes="40px" className="object-cover" />
              </button>
            ))}
          </div>
          <div className="my-1 h-px bg-[#e8f0ec]" />
          <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6b8a7d]">Or a design of your own</p>
          <button type="button" disabled={busy} onClick={() => image.current?.click()} className={row}>
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#e3f4ec] text-[#0e7c61]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="9" cy="9" r="2" /><path d="m21 15-4.5-4.5L6 21" /></svg>
            </span>
            <span>Image or screenshot<span className="block text-[12px] font-normal text-[#4a6358]">Any app or website you like</span></span>
          </button>
          <button type="button" disabled={busy} onClick={() => video.current?.click()} className={row}>
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#fff1e6] text-[#c25a10]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="5" width="14" height="14" rx="3" /><path d="m16 10 6-3v10l-6-3z" /></svg>
            </span>
            <span>Video<span className="block text-[12px] font-normal text-[#4a6358]">A screen recording; we use one frame</span></span>
          </button>
          {busy && <p className="px-2.5 py-1.5 text-[12px] text-[#4a6358]">Preparing your file…</p>}
          {error && <p role="alert" className="px-2.5 py-1.5 text-[12px] text-[#b42318]">{error}</p>}
          <input ref={image} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />
          <input ref={video} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />
        </div>,
        document.body,
      )}
    </div>
  );
}

/** The customer's attached image, shown inside a prompt box, with a button to remove it. */
export function AttachChip({ a, onClear, dark = false }: { a: Attachment; onClear: () => void; dark?: boolean }) {
  return (
    <span className={`inline-flex max-w-[220px] shrink-0 items-center gap-2 rounded-full py-1 pl-1 pr-1.5 text-[13px] font-semibold ${dark ? "bg-white/10 text-white" : "bg-[#e3f4ec] text-[#0F2A22]"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a local data URL, nothing to optimise */}
      <img src={`data:${a.mediaType};base64,${a.data}`} alt="" className="size-7 rounded-[6px] object-cover" />
      <span className="truncate">{a.kind === "video" ? "Video frame" : a.name}</span>
      <button type="button" onClick={onClear} aria-label="Remove your reference" className={`flex size-5 shrink-0 items-center justify-center rounded-full ${dark ? "hover:bg-white/15" : "hover:bg-[#cfe9dc]"}`}>
        <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6" /></svg>
      </button>
    </span>
  );
}
