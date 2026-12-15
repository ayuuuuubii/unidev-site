"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Film, Image as ImageIcon, Plus, X } from "lucide-react";
import { fileToAttachment, launchStudio, REF_APPS, setAttachment, setReference, type RefApp } from "../studio-app/launch";
import { useReference } from "../studio-app/useReference";
import { TryExample } from "./TryExample";
import { useAttachment } from "../studio-app/useAttachment";
import { FlairButton } from "./FlairButton";

gsap.registerPlugin(useGSAP);

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fan = (i: number, n: number) => {
  const offset = i - (n - 1) / 2;
  return { offset, angle: offset * 8.5, arcY: offset * offset * 5 };
};

/**
 * The hero's prompt composer (the "Magnetic Radial Fan", designed with Gemini). The + turns 135°, two media pills
 * slide out beside it, and our six app designs spring out below the box in a curved card-deck arc. Hovering a card
 * pulls it up; clicking it makes it the studio reference. A screenshot can also be pasted into the box. Sending
 * opens the studio exactly like before (same prompt, reference and attachment storage).
 */
export function PromptRadialFan({ placeholder = "A running app with quiet routes" }: { placeholder?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const fileImg = useRef<HTMLInputElement>(null);
  const fileVid = useRef<HTMLInputElement>(null);

  const [prompt, setPrompt] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ref, clearRef] = useReference();
  const [att, clearAtt] = useAttachment();

  const { contextSafe } = useGSAP({ scope: wrap });

  // Fan open / close.
  useGSAP(
    () => {
      const reduced = calm();
      const d = (s: number) => (reduced ? 0 : s);
      gsap.to(".v2-plus", { rotation: open ? 135 : 0, duration: d(0.4), ease: "back.out(2.2)" });
      const cards = gsap.utils.toArray<HTMLElement>(".v2-fan-card");
      if (open) {
        gsap.set(".v2-fan-stage", { autoAlpha: 1, pointerEvents: "auto" });
        cards.forEach((card, i) => {
          const { offset, angle, arcY } = fan(i, cards.length);
          gsap.fromTo(
            card,
            { x: -offset * 28, y: 46, rotation: 0, scale: 0.65, autoAlpha: 0 },
            { x: 0, y: arcY, rotation: angle, scale: 1, autoAlpha: 1, zIndex: 10 + i, duration: d(0.62), delay: d(i * 0.038), ease: "back.out(1.75)" },
          );
        });
        gsap.set(".v2-media-pill", { display: "inline-flex" });
        gsap.fromTo(".v2-media-pill", { x: -14, autoAlpha: 0, scale: 0.85 }, { x: 0, autoAlpha: 1, scale: 1, stagger: d(0.06), duration: d(0.4), ease: "back.out(2)" });
      } else {
        gsap.to(cards, {
          y: 28, scale: 0.72, rotation: 0, autoAlpha: 0, duration: d(0.24), stagger: d(0.02), ease: "power2.in",
          onComplete: () => { gsap.set(".v2-fan-stage", { autoAlpha: 0, pointerEvents: "none" }); },
        });
        // Once hidden, the pills take no room, so on a phone the button does not drop to a new line.
        gsap.to(".v2-media-pill", { x: -10, autoAlpha: 0, scale: 0.85, duration: d(0.2), ease: "power2.in", onComplete: () => { gsap.set(".v2-media-pill", { display: "none" }); } });
      }
    },
    { scope: wrap, dependencies: [open] },
  );

  // Magnetic pull: the hovered card rises and straightens, its neighbours step back a little.
  const hoverCard = contextSafe((idx: number, entering: boolean) => {
    if (calm()) return;
    const cards = gsap.utils.toArray<HTMLElement>(".v2-fan-card");
    cards.forEach((card, i) => {
      const { angle, arcY } = fan(i, cards.length);
      if (entering && i === idx) {
        gsap.to(card, { y: arcY - 26, scale: 1.16, rotation: 0, zIndex: 30, duration: 0.36, ease: "back.out(2)", overwrite: "auto" });
      } else {
        gsap.to(card, { y: arcY, scale: entering ? 0.96 : 1, rotation: angle, zIndex: 10 + i, duration: 0.34, ease: "power2.out", overwrite: "auto" });
      }
    });
  });

  const attachFile = async (file: File | undefined | null) => {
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
      if (fileImg.current) fileImg.current.value = "";
      if (fileVid.current) fileVid.current.value = "";
    }
  };

  const pickApp = (app: RefApp) => {
    setReference(app);
    setOpen(false);
  };

  const onPaste = (e: React.ClipboardEvent) => {
    const item = Array.from(e.clipboardData.items).find((i) => i.type.startsWith("image/"));
    const file = item?.getAsFile();
    if (file) {
      e.preventDefault();
      void attachFile(file);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return input.current?.focus();
    launchStudio(prompt.trim(), ref, form.current);
  };

  return (
    <div ref={wrap} className="v2-fan relative w-full max-w-[660px]">
      <input ref={fileImg} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => void attachFile(e.target.files?.[0])} />
      <input ref={fileVid} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={(e) => void attachFile(e.target.files?.[0])} />

      <form ref={form} onSubmit={submit} onPaste={onPaste} className="v2-composer relative z-20">
        {(ref || att) && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="v2-ref-pill">
              {ref ? `Reference: ${ref.name}` : `Uploaded: ${att?.kind === "video" ? "Video frame" : att?.name}`}
              <button type="button" onClick={() => (ref ? clearRef() : clearAtt())} aria-label="Clear reference" className="v2-ref-x">
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          </div>
        )}

        <label htmlFor="u-prompt" className="sr-only">Describe the app you want</label>
        <textarea
          id="u-prompt"
          ref={input}
          rows={2}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.current?.requestSubmit(); }
          }}
          placeholder={placeholder}
          className="block w-full resize-none border-0 bg-transparent px-1 text-[19px] font-semibold leading-snug text-[var(--u-ink)] outline-none placeholder:font-medium placeholder:text-[var(--u-ink-2)]"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--u-line)] pt-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="v2-fan-stage"
              aria-label={open ? "Close the reference designs" : "Add a reference: one of our designs, a screenshot or a video"}
              className={`v2-plus-btn ${open ? "is-open" : ""}`}
            >
              <Plus className="v2-plus h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" tabIndex={open ? 0 : -1} disabled={busy} onClick={() => fileImg.current?.click()} className="v2-media-pill v2-media-dark">
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" /> Screenshot
            </button>
            <button type="button" tabIndex={open ? 0 : -1} disabled={busy} onClick={() => fileVid.current?.click()} className="v2-media-pill v2-media-light">
              <Film className="h-3.5 w-3.5" aria-hidden="true" /> Video
            </button>
          </div>
          <FlairButton type="submit">Design my screens →</FlairButton>
        </div>
        {busy && <p className="mt-2 px-1 text-[13px] text-[var(--u-ink-2)]">Preparing your file…</p>}
        {error && <p role="alert" className="mt-2 px-1 text-[13px] text-[#b42318]">{error}</p>}
      </form>
      <TryExample />

      {/* The deck: our six designs in a curved arc, below the box. */}
      <div id="v2-fan-stage" className="v2-fan-stage" aria-hidden={!open}>
        <p className="v2-fan-hint">Pick a card from the deck<span className="v2-fan-hover"> · Hover to fan</span></p>
        <div className="v2-fan-row">
          {REF_APPS.map((app, idx) => (
            <button
              key={app.id}
              type="button"
              tabIndex={open ? 0 : -1}
              aria-label={`Use ${app.name} (${app.kind}) as the reference`}
              onMouseEnter={() => hoverCard(idx, true)}
              onMouseLeave={() => hoverCard(idx, false)}
              onFocus={() => hoverCard(idx, true)}
              onBlur={() => hoverCard(idx, false)}
              onClick={() => pickApp(app)}
              className="v2-fan-card"
            >
              <span className="v2-fan-screen">
                {/* eslint-disable-next-line @next/next/no-img-element -- small static preview */}
                <img src={`/previews/${app.slug}/cover.webp`} alt="" width={1170} height={2532} loading="lazy" />
              </span>
              <span className="v2-fan-name">{app.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
