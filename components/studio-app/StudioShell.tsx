"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RefApp } from "./launch";

/**
 * The studio workspace, stage 1 of canvas-plan.md ("the mix"): a chat on the left and a board on the right with every
 * screen of the app side by side, like a Figma page. The board pans (drag the background) and zooms (wheel, the
 * buttons, or click a screen to open it). The reference app, when one was picked, sits on the board as its own group.
 *
 * No generation is wired yet: the customer's screens are placeholders, and the chat asks them to create a free account
 * to run their first generation with their own AI (the prompt and reference are kept for after sign-up).
 */
type OS = "ios" | "android";
type Frame = { id: string; label: string; group: "ref" | "app"; src?: string };

const SCREEN_W = 236;
const SCREEN_H = Math.round(SCREEN_W * (2532 / 1170));
const GAP = 56;
const GROUP_GAP = 140;
const APP_SCREENS = ["Welcome", "Home", "Detail", "Cart", "Profile"];

function frames(ref: RefApp | null): Frame[] {
  const out: Frame[] = [];
  if (ref) {
    ["cover", "1", "2", "3"].forEach((n, i) =>
      out.push({ id: `ref-${n}`, label: `${ref.name} · ${["Home", "Screen 2", "Screen 3", "Screen 4"][i]}`, group: "ref", src: `/previews/${ref.slug}/${n}.webp` }),
    );
  }
  APP_SCREENS.forEach((l) => out.push({ id: `app-${l}`, label: l, group: "app" }));
  return out;
}

/** x position of each frame on the board: groups in a row, a wider gap between groups. */
function layout(list: Frame[]) {
  let x = 0;
  return list.map((f, i) => {
    if (i > 0) x += SCREEN_W + (list[i - 1]!.group !== f.group ? GROUP_GAP : GAP);
    return { ...f, x, y: 0 };
  });
}

export function StudioShell({ prompt, refApp, onClose }: { prompt: string; refApp: RefApp | null; onClose?: () => void }) {
  const board = useRef<HTMLDivElement>(null);
  const [os, setOs] = useState<OS>("ios");
  const [view, setView] = useState({ x: 0, y: 0, k: 0.6 });
  const [animate, setAnimate] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const placed = layout(frames(refApp));
  const width = (placed.at(-1)?.x ?? 0) + SCREEN_W;

  // Fit every screen in the board.
  const fit = useCallback(() => {
    const el = board.current;
    if (!el) return;
    const { width: bw, height: bh } = el.getBoundingClientRect();
    const k = Math.min((bw - 120) / width, (bh - 160) / SCREEN_H, 1);
    setAnimate(true);
    // On a narrow board the whole row would be unreadable: show the first screens of the customer's app at a
    // readable size instead, and let them pan for the rest.
    if (k < 0.32) {
      const kk = Math.min(1, (bh - 110) / SCREEN_H);
      const first = placed.find((f) => f.group === "app")?.x ?? 0;
      setView({ k: kk, x: 24 - first * kk, y: (bh - SCREEN_H * kk) / 2 + 14 });
      return;
    }
    setView({ k, x: (bw - width * k) / 2, y: (bh - SCREEN_H * k) / 2 + 10 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  useEffect(() => {
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [fit]);

  // Zoom around a point of the board (wheel or buttons).
  const zoomAt = (factor: number, px?: number, py?: number) => {
    const el = board.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = px ?? r.width / 2;
    const cy = py ?? r.height / 2;
    setView((v) => {
      const k = Math.min(2, Math.max(0.15, v.k * factor));
      return { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k };
    });
  };

  useEffect(() => {
    const el = board.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setAnimate(false);
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > Math.abs(e.deltaX) * 2) zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
      else setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });

  // Click a screen: select it and bring it to the middle at a readable size.
  const open = (f: { id: string; x: number }) => {
    const el = board.current;
    if (!el) return;
    const { width: bw, height: bh } = el.getBoundingClientRect();
    const k = Math.min(1, (bh - 120) / SCREEN_H);
    setSel(f.id);
    setAnimate(true);
    setView({ k, x: bw / 2 - (f.x + SCREEN_W / 2) * k, y: (bh - SCREEN_H * k) / 2 + 10 });
  };

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-frame]")) return;
    setAnimate(false);
    drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (d) setView((v) => ({ ...v, x: d.vx + e.clientX - d.x, y: d.vy + e.clientY - d.y }));
  };
  const onUp = () => { drag.current = null; };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const t = draft.trim();
    if (!t) return;
    setNotes((n) => [...n, t]);
    setDraft("");
    try { sessionStorage.setItem("studio-prompt", [prompt, ...notes, t].join("\n")); } catch {}
  };

  const android = os === "android";

  return (
    <div className="st flex h-full w-full flex-col bg-[#eef7f2] text-[#0F2A22]">
      {/* Top bar */}
      <header className="st-in flex h-14 shrink-0 items-center gap-3 border-b border-[#dcebe3] bg-white/85 px-4 backdrop-blur">
        <Link href="/" onClick={(e) => { if (onClose) { e.preventDefault(); onClose(); } }} className="flex items-center gap-2 rounded-full pr-2 focus-visible:outline-2 focus-visible:outline-[#0e7c61]">
          <img src="/home/logo.png" alt="" width={22} height={22} className="size-[22px] object-contain" />
          <span className="whitespace-nowrap text-[15px] font-bold tracking-[-0.03em]">uniDev Studio</span>
        </Link>
        <span className="hidden text-[#9fb8ad] sm:inline">/</span>
        <span className="hidden truncate text-[14px] text-[#2C4A3F] sm:inline">Untitled app</span>
        <div role="group" aria-label="Platform" className="ml-auto flex rounded-full border border-[#dcebe3] bg-[#eef7f2] p-1">
          {(["ios", "android"] as const).map((o) => (
            <button key={o} type="button" aria-pressed={os === o} onClick={() => setOs(o)} className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${os === o ? "bg-[#0F2A22] text-white" : "text-[#2C4A3F] hover:text-[#0F2A22]"}`}>
              {o === "ios" ? "iPhone" : "Android"}
            </button>
          ))}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row">
        {/* Chat */}
        <aside aria-label="Chat" className="st-in flex h-[44%] min-h-0 shrink-0 flex-col border-t border-[#dcebe3] bg-white/90 md:h-auto md:w-[360px] md:border-r md:border-t-0">
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
            <div className="ml-auto flex max-w-[88%] flex-col items-end gap-2">
              <p className="rounded-[18px] rounded-br-[6px] bg-[#0F2A22] px-4 py-2.5 text-[14.5px] leading-[21px] text-white">{prompt}</p>
              {refApp && <span className="rounded-full bg-[#e3f4ec] px-3 py-1 text-[12.5px] font-semibold text-[#0e7c61]">Reference: {refApp.name}</span>}
            </div>
            {notes.map((n, i) => (
              <p key={i} className="ml-auto max-w-[88%] rounded-[18px] rounded-br-[6px] bg-[#0F2A22] px-4 py-2.5 text-[14.5px] leading-[21px] text-white">{n}</p>
            ))}
            <div className="flex max-w-[92%] gap-2.5">
              <img src="/home/logo.png" alt="" width={26} height={26} className="mt-1 size-[26px] shrink-0 object-contain" />
              <div className="flex flex-col gap-3 rounded-[18px] rounded-tl-[6px] bg-[#eef7f2] px-4 py-3 text-[14.5px] leading-[22px] text-[#2C4A3F]">
                <p>
                  Got your idea{refApp ? <> and <b className="text-[#0F2A22]">{refApp.name}</b> as the reference</> : null}. I&rsquo;ve set up the board with the screens your app needs.
                </p>
                <p>Create a free account to generate them with your own AI. Your first 2 generations are free, and your idea is kept.</p>
                <div className="flex flex-wrap gap-2">
                  <Link href="/register?next=%2Fstudio%2Fnew" className="rounded-full bg-[#FF7A1A] px-4 py-2 text-[14px] font-bold text-[#2B1400] transition-colors hover:bg-[#FF8F3D]">
                    Create free account
                  </Link>
                  <Link href="/login?next=%2Fstudio%2Fnew" className="rounded-full px-3 py-2 text-[14px] font-semibold text-[#0e7c61] hover:text-[#0F2A22]">
                    Sign in
                  </Link>
                </div>
              </div>
            </div>
          </div>
          <form onSubmit={send} className="m-3 flex items-center gap-2 rounded-full border border-[#cfe4d9] bg-white py-1.5 pl-4 pr-1.5 focus-within:ring-2 focus-within:ring-[#0e7c61]/40">
            <label htmlFor="st-chat" className="sr-only">Add details to your idea</label>
            <input id="st-chat" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add details: colours, screens, mood…" className="min-w-0 flex-1 bg-transparent text-[14px] text-[#0F2A22] outline-none placeholder:text-[#7c958a]" />
            <button type="submit" aria-label="Add" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#FF7A1A] hover:bg-[#FF8F3D]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2B1400" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
            </button>
          </form>
        </aside>

        {/* Board */}
        <section
          ref={board}
          aria-label="Board"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="st-board relative min-h-0 flex-1 cursor-grab touch-none overflow-hidden active:cursor-grabbing"
        >
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, transition: animate ? "transform .6s cubic-bezier(.2,.8,.2,1)" : "none" }}
          >
            {placed.map((f, i) => {
              const firstOfGroup = i === 0 || placed[i - 1]!.group !== f.group;
              return (
                <div key={f.id} className="absolute" style={{ left: f.x, top: f.y, width: SCREEN_W }}>
                  {firstOfGroup && (
                    <p className="absolute -top-[64px] left-0 whitespace-nowrap text-[20px] font-bold tracking-[-0.02em] text-[#0F2A22]">
                      {f.group === "ref" ? `Reference · ${refApp?.name}` : "Your app"}
                    </p>
                  )}
                  <p className="mb-2 truncate text-[14px] font-medium text-[#5f7a6d]">{f.label}</p>
                  <button
                    type="button"
                    data-frame
                    onClick={() => open(f)}
                    aria-label={`Open ${f.label}`}
                    aria-pressed={sel === f.id}
                    className={`st-frame relative block w-full overflow-hidden bg-[#111] p-[7px] transition-[border-radius,box-shadow] duration-500 ${android ? "rounded-[30px]" : "rounded-[40px]"} ${sel === f.id ? "shadow-[0_0_0_4px_#5DC8A0,0_30px_60px_-30px_rgba(6,40,30,.55)]" : "shadow-[0_30px_60px_-30px_rgba(6,40,30,.55)]"}`}
                    style={{ height: SCREEN_H }}
                  >
                    <span className={`relative block size-full overflow-hidden bg-white transition-[border-radius] duration-500 ${android ? "rounded-[24px]" : "rounded-[33px]"}`}>
                      {f.src ? (
                        <Image src={f.src} alt="" fill sizes="240px" className="object-cover" />
                      ) : (
                        <span className="st-skel absolute inset-0 flex flex-col gap-3 p-4 pt-12" aria-hidden="true">
                          <span className="h-5 w-2/3 rounded-md" />
                          <span className="h-28 w-full rounded-2xl" />
                          <span className="h-4 w-1/2 rounded-md" />
                          <span className="flex gap-2"><span className="h-16 flex-1 rounded-xl" /><span className="h-16 flex-1 rounded-xl" /></span>
                          <span className="h-4 w-3/4 rounded-md" />
                          <span className="h-4 w-2/5 rounded-md" />
                          <span className="mt-auto h-10 w-full rounded-full" />
                        </span>
                      )}
                      <span aria-hidden="true" className={`absolute left-1/2 z-10 -translate-x-1/2 rounded-full bg-black ${android ? "top-2.5 size-2.5" : "top-2 h-[18px] w-[70px]"}`} />
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Zoom controls */}
          <div className="absolute bottom-4 right-4 flex items-center gap-1 rounded-full border border-[#dcebe3] bg-white/90 p-1 text-[13px] font-semibold text-[#0F2A22] shadow-[0_14px_30px_-20px_rgba(6,40,30,.5)] backdrop-blur">
            <button type="button" aria-label="Zoom out" onClick={() => { setAnimate(true); zoomAt(1 / 1.25); }} className="flex size-8 items-center justify-center rounded-full hover:bg-[#eef7f2]">−</button>
            <span className="w-12 text-center tabular-nums text-[#2C4A3F]" aria-live="polite">{Math.round(view.k * 100)}%</span>
            <button type="button" aria-label="Zoom in" onClick={() => { setAnimate(true); zoomAt(1.25); }} className="flex size-8 items-center justify-center rounded-full hover:bg-[#eef7f2]">+</button>
            <button type="button" onClick={() => { setSel(null); fit(); }} className="rounded-full px-3 py-1.5 hover:bg-[#eef7f2]">Fit</button>
          </div>
        </section>
      </div>

      <style>{`
.st-board{background-color:#e9f6f0;background-image:radial-gradient(rgba(14,124,97,.16) 1px,transparent 1px),radial-gradient(60% 55% at 90% 0%,rgba(255,226,204,.5),transparent 70%),radial-gradient(70% 60% at 10% 100%,rgba(93,200,160,.25),transparent 70%);background-size:22px 22px,100% 100%,100% 100%}
.st-skel>span,.st-skel>span>span{background:linear-gradient(100deg,#e7f2ec 30%,#f5faf7 50%,#e7f2ec 70%);background-size:300% 100%;animation:st-shimmer 1.6s linear infinite}
@keyframes st-shimmer{to{background-position:-300% 0}}
.st-frame:focus-visible{outline:3px solid #FF7A1A;outline-offset:4px}
@media (prefers-reduced-motion:reduce){.st-skel>span,.st-skel>span>span{animation:none}.st *{transition:none!important}}
`}</style>
    </div>
  );
}
