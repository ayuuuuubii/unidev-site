"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RefApp } from "./launch";
import { useGeneration, type GenScreen, type Initial, type Target } from "./useGeneration";
import { STUDIO_MODELS } from "@/lib/studio/limits";
import { withOs, withScript } from "./frame-html";
import { SharePanel } from "./SharePanel";
import { BriefPanel } from "./BriefPanel";
import { CreditsPanel } from "./CreditsPanel";
import { TokensPanel } from "./TokensPanel";
import { useAttachment } from "./useAttachment";
import type { Attachment } from "./launch";
import { Loop, LoopPreload, useLoopState } from "./Loop";
import { OUTLINE_MAX, outlineLine, readOutline, saveOutline, starterOutline } from "./outline";
import "./studio-app.css";

/**
 * The studio workspace, stage 1 of canvas-plan.md ("the mix"): a chat on the left and a board on the right with every
 * screen of the app side by side, like a Figma page. The board pans (drag the background) and zooms (wheel, the
 * buttons, or click a screen to open it). The reference app, when one was picked, sits on the board as its own group.
 *
 * Signed-out customers see placeholder screens and are asked to create a free account (the idea is kept). Signed-in
 * customers add their own Anthropic key and generate: the steps stream into the chat and each screen fills in live on
 * the board as the AI writes it, in a sandboxed frame, as iPhone or Android.
 *
 * On a saved app the board is live: click a screen to select it, then click any element in it (click again to select
 * what contains it). The chat request is aimed at that screen or element. Selection uses a small script of ours inside
 * the frame (sandboxed with scripts only, so the screen has no access to the page, cookies or account); it only reports
 * what was clicked. Drafts being written show without any script.
 */
type OS = "ios" | "android";
type Frame = { id: string; label: string; group: "ref" | "app"; src?: string; html?: string; draft?: string; working?: boolean };
type Pick = { frame: string; path: string; label: string; tag: string; html: string };

const SCREEN_W = 236;
const SCREEN_H = Math.round(SCREEN_W * (2532 / 1170));
const GAP = 56;
const GROUP_GAP = 140;
const APP_SCREENS = ["Welcome", "Home", "Browse", "Detail", "Checkout", "Profile"];
const INNER_H = SCREEN_H - 14;
const NL = String.fromCharCode(10);
const DOC_SCALE = INNER_H / 844;

function frames(ref: RefApp | null, app: GenScreen[], own: Attachment | null, outline: string[]): Frame[] {
  const out: Frame[] = [];
  if (own) out.push({ id: "ref-own", label: own.kind === "video" ? "Your reference · video frame" : "Your reference", group: "ref", src: `data:${own.mediaType};base64,${own.data}` });
  if (ref) {
    ["cover", "1", "2", "3"].forEach((n, i) =>
      out.push({ id: `ref-${n}`, label: `${ref.name} · ${["Home", "Screen 2", "Screen 3", "Screen 4"][i]}`, group: "ref", src: `/previews/${ref.slug}/${n}.webp` }),
    );
  }
  if (app.length) app.forEach((s) => out.push({ id: `app-${s.id}`, label: s.title, group: "app", html: s.html, draft: s.draft, working: s.working }));
  else outline.forEach((l, i) => out.push({ id: `app-o${i}`, label: l.trim() || APP_SCREENS[i]!, group: "app" }));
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

export function StudioShell({ prompt, refApp, onClose, initial }: { prompt: string; refApp: RefApp | null; onClose?: () => void; initial?: Initial }) {
  const board = useRef<HTMLDivElement>(null);
  const [os, setOs] = useState<OS>("ios");
  const [view, setView] = useState({ x: 0, y: 0, k: 0.6 });
  const [animate, setAnimate] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const [sharing, setSharing] = useState(false);
  const [briefing, setBriefing] = useState(false);
  const [crediting, setCrediting] = useState(false);
  const [tokening, setTokening] = useState(false);
  const docs = useRef(new Map<string, HTMLIFrameElement>());
  const [notes, setNotes] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const gen = useGeneration(initial);
  const lastChat = gen.chat[gen.chat.length - 1];
  const loop = useLoopState({
    signedIn: gen.me ? gen.me.signedIn : null,
    running: gen.state === "running",
    busy: gen.busy,
    screens: gen.screens.length,
    error: gen.state === "error",
    done: gen.state === "done",
    chatLength: gen.chat.length,
    lastChatError: Boolean(lastChat?.role === "uni" && lastChat.error),
  });
  const saved = Boolean(gen.projectId);
  const [att] = useAttachment();
  const own = initial ? null : att;
  // Before the first generation the board shows a starter outline: a local template, renamable, not the AI's plan.
  const template = useMemo(() => starterOutline(prompt, refApp?.id ?? null), [prompt, refApp?.id]);
  const [outline, setOutlineState] = useState<string[]>(() => readOutline(prompt) ?? template);
  const setOutline = (i: number, v: string) => {
    const next = outline.map((s, k) => (k === i ? v.slice(0, OUTLINE_MAX) : s));
    setOutlineState(next);
    saveOutline(prompt, outlineLine(next, template) ? next : null);
  };
  const resetOutline = () => { setOutlineState(template); saveOutline(prompt, null); };
  const outlining = !saved && !gen.screens.length && gen.state !== "running";
  const brief = () => {
    const base = [prompt, ...notes].join(NL);
    const line = outlineLine(outline, template);
    return line && base.length + line.length + 1 <= 4000 ? `${base}${NL}${line}` : base;
  };
  const placed = layout(frames(refApp, gen.screens, own, outline));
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

  const clearPick = () => {
    if (pick) docs.current.get(pick.frame)?.contentWindow?.postMessage({ uni: "clear" }, "*");
    setPick(null);
  };
  const clearSelection = () => { clearPick(); setSel(null); };

  // Messages from our picker script inside the selected screen: an element was clicked, the wheel moved, or Escape.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data as { uni?: string; [k: string]: unknown } | null;
      if (!d || typeof d.uni !== "string") return;
      const entry = [...docs.current.entries()].find(([, el]) => el.contentWindow === e.source);
      if (!entry) return;
      const [frame, el] = entry;
      if (d.uni === "pick" && typeof d.path === "string") {
        setPick({ frame, path: d.path.slice(0, 600), label: String(d.label ?? "").slice(0, 80), tag: String(d.tag ?? "").slice(0, 20), html: String(d.html ?? "").slice(0, 1500) });
      } else if (d.uni === "esc") {
        clearSelection();
      } else if (d.uni === "wheel" && board.current) {
        const r = el.getBoundingClientRect();
        const b = board.current.getBoundingClientRect();
        const s = r.width / 390;
        const px = r.left + Number(d.x) * s - b.left;
        const py = r.top + Number(d.y) * s - b.top;
        const dx = Number(d.dx) || 0;
        const dy = Number(d.dy) || 0;
        setAnimate(false);
        if (d.ctrl || Math.abs(dy) > Math.abs(dx) * 2) zoomAt(Math.exp(-dy * 0.0015), px, py);
        else setView((v) => ({ ...v, x: v.x - dx, y: v.y - dy }));
      }
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") clearSelection(); };
    addEventListener("message", onMsg);
    addEventListener("keydown", onKey);
    return () => { removeEventListener("message", onMsg); removeEventListener("keydown", onKey); };
  });

  // The selected screen (and element) for the next chat request, when the app is saved.
  const selScreen = saved && sel?.startsWith("app-") ? gen.screens.find((s) => `app-${s.id}` === sel && s.html) : undefined;
  const target: Target | undefined = selScreen
    ? { screenId: selScreen.id, element: pick && pick.frame === sel ? { path: pick.path, label: pick.label, tag: pick.tag, html: pick.html } : undefined }
    : undefined;
  const targetLabel = selScreen ? `${selScreen.title}${target?.element ? ` › ${kindOf(target.element.tag)}${target.element.label ? ` “${target.element.label}”` : ""}` : ""}` : "";

  // Click a screen: select it and bring it to the middle at a readable size.
  const open = (f: { id: string; x: number }) => {
    const el = board.current;
    if (!el) return;
    const { width: bw, height: bh } = el.getBoundingClientRect();
    const k = Math.min(1, (bh - 120) / SCREEN_H);
    if (sel !== f.id) clearPick();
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
    // A saved app: the message is a change request for the AI (it needs the key, asked for in the chat).
    if (saved) {
      if (gen.busy || !KEY_RE.test(gen.apiKey.trim())) return;
      setDraft("");
      void gen.edit(t, target, targetLabel || undefined);
      clearPick();
      return;
    }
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
        <span className="hidden truncate text-[14px] text-[#2C4A3F] sm:inline">{gen.appName || "Untitled app"}</span>
        {saved && (
          <div className="ml-auto flex items-center gap-1">
            <Link href={`/studio/p/${gen.projectId}/play`} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-[#2C4A3F] hover:bg-[#eef7f2] hover:text-[#0F2A22]">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg>
              Preview
            </Link>
            <div className="relative">
              <button type="button" aria-expanded={tokening} onClick={() => { setTokening((v) => !v); setCrediting(false); setSharing(false); }} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-[#2C4A3F] hover:bg-[#eef7f2] hover:text-[#0F2A22]">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" /></svg>
                Tokens
              </button>
              {tokening && (
                <div role="dialog" aria-label="Tokens" className="absolute right-0 top-11 z-40 w-[320px] rounded-2xl border border-[#dcebe3] bg-white p-4 shadow-[0_24px_50px_-20px_rgba(6,40,30,.45)]">
                  <TokensPanel key={`${gen.projectId}-${gen.chat.length}-${gen.screens.map((x) => x.html?.length ?? 0).join(".")}`} projectId={gen.projectId} />
                </div>
              )}
            </div>
            <div className="relative">
              <button type="button" aria-expanded={crediting} onClick={() => { setCrediting((v) => !v); setSharing(false); setTokening(false); }} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-[#2C4A3F] hover:bg-[#eef7f2] hover:text-[#0F2A22]">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M14.5 9.5a3.5 3.5 0 1 0 0 5" /></svg>
                Credits
              </button>
              {crediting && (
                <div role="dialog" aria-label="Credits and licences" className="absolute right-0 top-11 z-40 w-[320px] rounded-2xl border border-[#dcebe3] bg-white p-4 shadow-[0_24px_50px_-20px_rgba(6,40,30,.45)]">
                  <CreditsPanel key={`${gen.projectId}-${gen.screens.map((x) => x.html?.length ?? 0).join(".")}`} projectId={gen.projectId} />
                </div>
              )}
            </div>
            <div className="relative">
              <button type="button" aria-expanded={sharing} onClick={() => { setSharing((v) => !v); setCrediting(false); setTokening(false); }} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-[#2C4A3F] hover:bg-[#eef7f2] hover:text-[#0F2A22]">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h3v-3" /></svg>
                Open on phone
              </button>
              {sharing && (
                <div role="dialog" aria-label="Open on your phone" className="absolute right-0 top-11 z-40 w-[280px] rounded-2xl border border-[#dcebe3] bg-white p-4 shadow-[0_24px_50px_-20px_rgba(6,40,30,.45)]">
                  <SharePanel projectId={gen.projectId} initial={gen.shareId} />
                </div>
              )}
            </div>
          </div>
        )}
        {saved && (
          <button type="button" onClick={() => void gen.undo()} disabled={!gen.canUndo} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-[#2C4A3F] hover:bg-[#eef7f2] hover:text-[#0F2A22] disabled:cursor-not-allowed disabled:opacity-40">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>
            Undo
          </button>
        )}
        <div role="group" aria-label="Platform" className={`${saved ? "" : "ml-auto "}flex rounded-full border border-[#dcebe3] bg-[#eef7f2] p-1`}>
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
          <Loop state={loop} className="border-b border-[#e3efe8] px-4 py-1.5" />
          <LoopPreload />
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
            <div className="ml-auto flex max-w-[88%] flex-col items-end gap-2">
              <p className="rounded-[18px] rounded-br-[6px] bg-[#0F2A22] px-4 py-2.5 text-[14.5px] leading-[21px] text-white">{prompt}</p>
              {refApp && <span className="rounded-full bg-[#e3f4ec] px-3 py-1 text-[12.5px] font-semibold text-[#0e7c61]">Reference: {refApp.name}</span>}
              {own && <span className="rounded-full bg-[#e3f4ec] px-3 py-1 text-[12.5px] font-semibold text-[#0e7c61]">Reference: your {own.kind === "video" ? "video" : "image"}</span>}
            </div>
            {notes.map((n, i) => (
              <p key={i} className="ml-auto max-w-[88%] rounded-[18px] rounded-br-[6px] bg-[#0F2A22] px-4 py-2.5 text-[14.5px] leading-[21px] text-white">{n}</p>
            ))}
            {outlining && <OutlineCard screens={outline} edited={Boolean(outlineLine(outline, template))} onChange={setOutline} onReset={resetOutline} />}
            <UniMessage gen={gen} refApp={refApp} onGenerate={() => gen.generate(brief(), refApp?.id ?? null, own)} />
            {gen.chat.map((m, i) =>
              m.role === "user" ? (
                <p key={i} className="ml-auto max-w-[88%] rounded-[18px] rounded-br-[6px] bg-[#0F2A22] px-4 py-2.5 text-[14.5px] leading-[21px] text-white">{m.text}</p>
              ) : (
                <Bubble key={i}><p role={m.error ? "alert" : undefined} className={m.error ? "rounded-xl bg-[#fff1e8] px-3 py-2 text-[#8a3a00]" : undefined}>{m.text}</p></Bubble>
              ),
            )}
            {gen.busy && gen.steps.length > 0 && (
              <Bubble>
                <ol className="flex flex-col gap-1.5">
                  {gen.steps.map((t, i) => (
                    <li key={i} className="flex items-center gap-2">
                      {i === gen.steps.length - 1 ? <span aria-hidden="true" className="st-spin size-3.5 shrink-0 rounded-full border-2 border-[#0e7c61] border-t-transparent" /> : <span aria-hidden="true" className="text-[#0e7c61]">✓</span>}
                      {t}
                    </li>
                  ))}
                </ol>
              </Bubble>
            )}
          </div>
          {saved && (
            <div className="mx-3 mt-2 flex items-center justify-between gap-2">
              <span className="text-[12.5px] text-[#5f7a6d]">Prefer your own agent?</span>
              <button type="button" aria-haspopup="dialog" onClick={() => setBriefing(true)} className="flex items-center gap-1.5 rounded-full border border-[#cfe4d9] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#0F2A22] hover:border-[#0e7c61]">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 3h7v7M10 14 21 3M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" /></svg>
                Brief my agent
              </button>
            </div>
          )}
          {saved && gen.projectId && (
            <BriefPanel
              open={briefing}
              onClose={() => setBriefing(false)}
              appId={gen.projectId}
              appName={gen.appName}
              screen={selScreen ? { id: selScreen.id, title: selScreen.title } : undefined}
              element={target?.element ? `${kindOf(target.element.tag)}${target.element.label ? ` "${target.element.label}"` : ""}` : undefined}
            />
          )}
          {saved && (
            <div className="mx-3 -mb-1 mt-2 flex min-h-[30px] flex-wrap items-center gap-2 text-[12.5px]">
              {selScreen ? (
                <span className="flex max-w-full items-center gap-1.5 rounded-full bg-[#fff1e6] py-1 pl-3 pr-1 font-semibold text-[#8a3a00]">
                  <span className="truncate">Editing: {targetLabel}</span>
                  <button type="button" aria-label="Clear selection" onClick={() => (pick ? clearPick() : clearSelection())} className="flex size-5 shrink-0 items-center justify-center rounded-full hover:bg-[#ffe0c8]">×</button>
                </span>
              ) : (
                <span className="text-[#5f7a6d]">Click a screen, then any element in it, to change just that. Or ask for new pages.</span>
              )}
              {selScreen && !pick && <span className="text-[#5f7a6d]">Click any element in the screen to target it.</span>}
              {pick && <span className="text-[#5f7a6d]">Click again to select what contains it.</span>}
            </div>
          )}
          {/* On a phone the chat is a short panel, so the sign-up buttons in the message sit below its fold. Keep them in view here. */}
          {gen.me && !gen.me.signedIn && (
            <div className="mx-3 mt-2 flex items-center gap-2 md:hidden">
              <Link href="/register?next=%2Fstudio%2Fnew" className={`${btn} flex-1 text-center`}>Create free account</Link>
              <Link href="/login?next=%2Fstudio%2Fnew" className="rounded-full px-3 py-2 text-[14px] font-semibold text-[#0e7c61] hover:text-[#0F2A22]">Sign in</Link>
            </div>
          )}
          <form onSubmit={send} className="m-3 flex items-center gap-2 rounded-full border border-[#cfe4d9] bg-white py-1.5 pl-4 pr-1.5 focus-within:ring-2 focus-within:ring-[#0e7c61]/40">
            <label htmlFor="st-chat" className="sr-only">{saved ? "Ask for a change" : "Add details to your idea"}</label>
            <input id="st-chat" value={draft} disabled={gen.busy} onChange={(e) => setDraft(e.target.value)} placeholder={saved ? (selScreen ? `Change ${target?.element ? "this element" : selScreen.title}…` : "Ask for a change, or a new page…") : "Add details: colours, screens, mood…"} className="min-w-0 flex-1 bg-transparent text-[14px] text-[#0F2A22] outline-none placeholder:text-[#7c958a]" />
            <button type="submit" aria-label={saved ? "Send" : "Add"} disabled={gen.busy} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#FF7A1A] hover:bg-[#FF8F3D] disabled:opacity-50">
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
              const live = Boolean(f.draft) || Boolean(f.working);
              // The selected screen of a saved app takes clicks itself (element picking); the others open on click.
              const picking = saved && !gen.busy && sel === f.id && Boolean(f.html) && !live;
              return (
                <div key={f.id} className="absolute" style={{ left: f.x, top: f.y, width: SCREEN_W }}>
                  {firstOfGroup && (
                    <p className="absolute -top-[64px] left-0 whitespace-nowrap text-[20px] font-bold tracking-[-0.02em] text-[#0F2A22]">
                      {f.group === "ref" ? `Reference · ${refApp?.name}` : gen.screens.length ? "Your app" : "Starter outline"}
                    </p>
                  )}
                  <p className="mb-2 flex items-center gap-2 truncate text-[14px] font-medium text-[#5f7a6d]">
                    {f.label}
                    {live && <span className="flex items-center gap-1.5 rounded-full bg-[#fff1e6] px-2 py-0.5 text-[11px] font-bold text-[#c25400]"><span aria-hidden="true" className="st-dot size-1.5 rounded-full bg-[#FF7A1A]" />{f.html && !f.draft ? "Updating" : "Designing"}</span>}
                  </p>
                  <div
                    className={`st-frame relative block w-full overflow-hidden bg-[#111] p-[7px] transition-[border-radius,box-shadow] duration-500 ${android ? "rounded-[30px]" : "rounded-[40px]"} ${live ? "st-live" : sel === f.id ? "shadow-[0_0_0_4px_#5DC8A0,0_30px_60px_-30px_rgba(6,40,30,.55)]" : "shadow-[0_30px_60px_-30px_rgba(6,40,30,.55)]"}`}
                    style={{ height: SCREEN_H }}
                  >
                    <span className={`relative block size-full overflow-hidden bg-white transition-[border-radius] duration-500 ${android ? "rounded-[24px]" : "rounded-[33px]"}`}>
                      {f.src ? (
                        <Image src={f.src} alt="" fill sizes="240px" unoptimized={f.src.startsWith("data:")} className={f.id === "ref-own" ? "object-contain bg-white" : "object-cover"} />
                      ) : f.draft ? (
                        // Live: the HTML as the AI writes it, no scripts at all.
                        <iframe
                          title={`${f.label} (being written)`}
                          sandbox=""
                          tabIndex={-1}
                          srcDoc={withOs(draftDoc(f.draft), os)}
                          className="pointer-events-none absolute left-1/2 top-0 border-0 bg-white"
                          style={{ width: 390, height: 844, transform: `translateX(-50%) scale(${DOC_SCALE})`, transformOrigin: "top center" }}
                        />
                      ) : f.html ? (
                        <iframe
                          ref={(el) => { if (el) docs.current.set(f.id, el); else docs.current.delete(f.id); }}
                          title={f.label}
                          sandbox="allow-scripts"
                          tabIndex={picking ? 0 : -1}
                          srcDoc={withPicker(withOs(f.html, os))}
                          className={`st-doc absolute left-1/2 top-0 border-0 ${picking ? "" : "pointer-events-none"}`}
                          style={{ width: 390, height: 844, transform: `translateX(-50%) scale(${DOC_SCALE})`, transformOrigin: "top center" }}
                        />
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
                      {!f.html && !f.draft && <span aria-hidden="true" className={`absolute left-1/2 z-10 -translate-x-1/2 rounded-full bg-black ${android ? "top-2.5 size-2.5" : "top-2 h-[18px] w-[70px]"}`} />}
                    </span>
                    {!picking && <button
                      type="button"
                      data-frame
                      onClick={() => open(f)}
                      aria-label={`Open ${f.label}`}
                      aria-pressed={sel === f.id}
                      className={`st-open absolute inset-0 z-20 ${android ? "rounded-[30px]" : "rounded-[40px]"}`}
                    />}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Zoom controls */}
          <div className="absolute bottom-4 right-4 flex items-center gap-1 rounded-full border border-[#dcebe3] bg-white/90 p-1 text-[13px] font-semibold text-[#0F2A22] shadow-[0_14px_30px_-20px_rgba(6,40,30,.5)] backdrop-blur">
            <button type="button" aria-label="Zoom out" onClick={() => { setAnimate(true); zoomAt(1 / 1.25); }} className="flex size-8 items-center justify-center rounded-full hover:bg-[#eef7f2]">−</button>
            <span className="w-12 text-center tabular-nums text-[#2C4A3F]" aria-live="polite">{Math.round(view.k * 100)}%</span>
            <button type="button" aria-label="Zoom in" onClick={() => { setAnimate(true); zoomAt(1.25); }} className="flex size-8 items-center justify-center rounded-full hover:bg-[#eef7f2]">+</button>
            <button type="button" onClick={() => { clearSelection(); fit(); }} className="rounded-full px-3 py-1.5 hover:bg-[#eef7f2]">Fit</button>
          </div>
        </section>
      </div>

      <style>{`
.st-board{background-color:#e9f6f0;background-image:radial-gradient(rgba(14,124,97,.16) 1px,transparent 1px),radial-gradient(60% 55% at 90% 0%,rgba(255,226,204,.5),transparent 70%),radial-gradient(70% 60% at 10% 100%,rgba(93,200,160,.25),transparent 70%);background-size:22px 22px,100% 100%,100% 100%}
.st-skel>span,.st-skel>span>span{background:linear-gradient(100deg,#e7f2ec 30%,#f5faf7 50%,#e7f2ec 70%);background-size:300% 100%;animation:st-shimmer 1.6s linear infinite}
@keyframes st-shimmer{to{background-position:-300% 0}}
.st-open:focus-visible{outline:3px solid #FF7A1A;outline-offset:4px}
.st-doc{animation:st-in .5s ease-out}
@keyframes st-in{from{opacity:0}}
.st-spin{animation:st-rot .8s linear infinite}
.st-live{box-shadow:0 0 0 3px #FF7A1A,0 0 38px 4px rgba(255,122,26,.45),0 30px 60px -30px rgba(6,40,30,.55);animation:st-glow 1.6s ease-in-out infinite}
@keyframes st-glow{50%{box-shadow:0 0 0 3px #FFB27A,0 0 18px 0 rgba(255,122,26,.25),0 30px 60px -30px rgba(6,40,30,.55)}}
.st-dot{animation:st-blink 1s ease-in-out infinite}
@keyframes st-blink{50%{opacity:.3}}
@keyframes st-rot{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.st-skel>span,.st-skel>span>span,.st-doc,.st-spin,.st-live,.st-dot{animation:none}.st *{transition:none!important}}
`}</style>
    </div>
  );
}

/** A screen being written: what has arrived so far, without the Markdown fence the model may open with. */
function draftDoc(raw: string) {
  return raw.replace(/^\s*```(?:html)?\s*/i, "");
}

/** Plain name for a picked element, for the chat. */
function kindOf(tag: string) {
  if (tag === "button" || tag === "a") return tag === "a" ? "link" : "button";
  if (/^h[1-6]$/.test(tag)) return "heading";
  if (tag === "img" || tag === "svg") return "image";
  if (tag === "input" || tag === "select" || tag === "textarea") return "field";
  if (tag === "nav") return "navigation";
  return "element";
}

/**
 * Our picker, added to finished screens. It runs inside the sandboxed frame (scripts allowed, no same-origin), so it
 * can only outline elements and post what was clicked to the studio: its CSS path, tag, label and the start of its
 * HTML. Clicking the selected element again selects its container. The wheel is passed on so the board still zooms.
 */
const PICKER = String.raw`<script>(()=>{let h=null,s=null;
const st=document.createElement("style");st.textContent="[data-uh]{outline:2px dashed #FF7A1A!important;outline-offset:2px;cursor:pointer!important}[data-us]{outline:3px solid #FF7A1A!important;outline-offset:2px}";document.head.appendChild(st);
const path=e=>{const p=[];for(;e&&e.nodeType===1&&e!==document.documentElement;e=e.parentElement){let i=1,x=e;while((x=x.previousElementSibling))if(x.tagName===e.tagName)i++;p.unshift(e.tagName.toLowerCase()+":nth-of-type("+i+")")}return p.join(" > ")};
const near=t=>{if(!(t instanceof Element))return null;const c=t.closest("button,a,[role=button],input,select,textarea,svg,img");return c||t};
document.addEventListener("mouseover",e=>{const t=near(e.target);if(h)h.removeAttribute("data-uh");h=t&&t!==document.body?t:null;if(h)h.setAttribute("data-uh","")});
document.addEventListener("mouseleave",()=>{if(h)h.removeAttribute("data-uh");h=null});
document.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();let t=near(e.target);if(!t)return;if(s&&(t===s||s.contains(t))&&s.parentElement&&s.parentElement!==document.documentElement)t=s.parentElement;if(t===document.body||t===document.documentElement)return;if(s)s.removeAttribute("data-us");s=t;t.setAttribute("data-us","");
const c=t.cloneNode(true);c.removeAttribute("data-uh");c.removeAttribute("data-us");c.querySelectorAll("[data-uh],[data-us]").forEach(n=>{n.removeAttribute("data-uh");n.removeAttribute("data-us")});
parent.postMessage({uni:"pick",path:path(t),tag:t.tagName.toLowerCase(),label:(t.getAttribute("aria-label")||t.innerText||t.textContent||"").trim().replace(/\s+/g," ").slice(0,80),html:c.outerHTML.slice(0,1500)},"*")},true);
addEventListener("wheel",e=>{e.preventDefault();parent.postMessage({uni:"wheel",dx:e.deltaX,dy:e.deltaY,ctrl:e.ctrlKey||e.metaKey,x:e.clientX,y:e.clientY},"*")},{passive:false});
addEventListener("keydown",e=>{if(e.key==="Escape")parent.postMessage({uni:"esc"},"*")});
addEventListener("message",e=>{if(e.source===parent&&e.data&&e.data.uni==="clear"&&s){s.removeAttribute("data-us");s=null}});})()</script>`;

function withPicker(html: string) {
  return withScript(html, PICKER);
}

const btn = "rounded-full bg-[#FF7A1A] px-4 py-2 text-[14px] font-bold text-[#2B1400] transition-colors hover:bg-[#FF8F3D] disabled:cursor-not-allowed disabled:opacity-50";

/** uniDev's message in the chat: sign-up, the key form, the live steps or the result, depending on where the customer is. */
function UniMessage({ gen, refApp, onGenerate }: { gen: ReturnType<typeof useGeneration>; refApp: RefApp | null; onGenerate: () => void }) {
  const { me, state } = gen;
  const ready = gen.screens.filter((s) => s.html).length;
  const keyOk = KEY_RE.test(gen.apiKey.trim());
  let body: React.ReactNode;

  if (!me) body = <p>One moment…</p>;
  else if (!me.signedIn)
    body = (
      <>
        <p>
          Got your idea{refApp ? <> and <b className="text-[#0F2A22]">{refApp.name}</b> as the reference</> : null}. I&rsquo;ve set up the board with the screens your app needs.
        </p>
        <p>Create a free account to generate them with your own AI. Your first 2 generations are free, and your idea is kept.</p>
        <div className="hidden flex-wrap gap-2 md:flex">
          <Link href="/register?next=%2Fstudio%2Fnew" className={btn}>Create free account</Link>
          <Link href="/login?next=%2Fstudio%2Fnew" className="rounded-full px-3 py-2 text-[14px] font-semibold text-[#0e7c61] hover:text-[#0F2A22]">Sign in</Link>
        </div>
      </>
    );
  else if (state === "running")
    body = (
      <>
        <ol className="flex flex-col gap-1.5">
          {gen.steps.map((t, i) => (
            <li key={i} className="flex items-center gap-2">
              {i === gen.steps.length - 1 ? <span aria-hidden="true" className="st-spin size-3.5 shrink-0 rounded-full border-2 border-[#0e7c61] border-t-transparent" /> : <span aria-hidden="true" className="text-[#0e7c61]">✓</span>}
              {t}
            </li>
          ))}
        </ol>
        {gen.screens.length > 0 && <p className="text-[13px] font-semibold text-[#0e7c61]">{ready} of {gen.screens.length} screens ready</p>}
        <p className="text-[13px] text-[#5f7a6d]">This takes a few minutes. Keep this tab open.</p>
      </>
    );
  else if (state === "done")
    body = (
      <>
        <p><b className="text-[#0F2A22]">{gen.appName}</b> is ready: {gen.screens.length} screens, for iPhone and Android. Click a screen to open it, or switch the platform at the top. To try it on your phone, use <b className="text-[#0F2A22]">Open on phone</b> at the top: it gives you a QR code.</p>
        {gen.usage && <p className="rounded-xl bg-white/70 px-3 py-2 text-[13px] text-[#2C4A3F]">This generation used <b className="text-[#0F2A22]">{(gen.usage.input + gen.usage.output).toLocaleString("en")}</b> tokens ({gen.usage.input.toLocaleString("en")} in, {gen.usage.output.toLocaleString("en")} out), billed by your AI provider. Every version&rsquo;s tokens are under <b>Tokens</b> at the top.</p>}
        <p>Ask me for changes below. Each change is saved as a new version, and Undo brings back the one before. Changes are free.</p>
        {!keyOk && <KeyFields gen={gen} />}
        <p className="text-[13px] text-[#5f7a6d]">{me.left > 0 ? `${me.left} free generation${me.left === 1 ? "" : "s"} left.` : "No free generations left. Plans are coming soon."}</p>
      </>
    );
  else if (me.left <= 0)
    body = <p>You&rsquo;ve used your 2 free generations. Plans are coming soon; editing your screens stays free.</p>;
  else
    body = (
      <>
        {state === "error" ? (
          <p role="alert" className="rounded-xl bg-[#fff1e8] px-3 py-2 text-[#8a3a00]">{gen.error}</p>
        ) : (
          <p>
            Got your idea{refApp ? <> and <b className="text-[#0F2A22]">{refApp.name}</b> as the reference</> : null}. Add your Anthropic API key and I&rsquo;ll design 6 screens for iPhone and Android.
          </p>
        )}
        <form onSubmit={(e) => { e.preventDefault(); if (keyOk) onGenerate(); }} className="flex flex-col gap-2.5">
          <KeyFields gen={gen} />
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={!keyOk} className={btn}>{state === "error" ? "Try again" : "Generate my app"}</button>
            <span className="text-[13px] font-semibold text-[#0e7c61]">{me.left} of 2 free generations left</span>
          </div>
          <TokenEstimate />
        </form>
      </>
    );

  return <Bubble>{body}</Bubble>;
}

const KEY_RE = /^sk-ant-[\w-]{20,}$/;

/** Before generating: how many tokens one app usually costs, so the customer knows what their AI will bill. */
function TokenEstimate() {
  const [e, setE] = useState<{ low: number; high: number } | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/studio/estimate").then((r) => (r.ok ? r.json() : null)).then((d) => live && d && setE(d)).catch(() => {});
    return () => { live = false; };
  }, []);
  if (!e) return null;
  const k = (n: number) => `${Math.round(n / 1000)}k`;
  return <p className="text-[12.5px] leading-[18px] text-[#5f7a6d]">One app usually costs about <b className="text-[#0F2A22]">{k(e.low)} to {k(e.high)} tokens</b> on your AI account. You see the exact count when it&rsquo;s done.</p>;
}

/** A message from uniDev in the chat. */
function Bubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex max-w-[92%] gap-2.5">
      <img src="/home/logo.png" alt="" width={26} height={26} className="mt-1 size-[26px] shrink-0 object-contain" />
      <div aria-live="polite" className="flex min-w-0 flex-1 flex-col gap-3 rounded-[18px] rounded-tl-[6px] bg-[#eef7f2] px-4 py-3 text-[14.5px] leading-[22px] text-[#2C4A3F]">
        {children}
      </div>
    </div>
  );
}

/** The customer's Anthropic key and model. The key stays in this browser (localStorage) and goes with each request. */
function KeyFields({ gen }: { gen: ReturnType<typeof useGeneration> }) {
  return (
    <>
          <label className="flex flex-col gap-1 text-[13px] font-semibold text-[#0F2A22]">
            Anthropic API key
            <input
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={gen.apiKey}
              onChange={(e) => gen.setApiKey(e.target.value)}
              placeholder="sk-ant-…"
              className="rounded-xl border border-[#cfe4d9] bg-white px-3 py-2 text-[14px] font-normal text-[#0F2A22] outline-none focus:ring-2 focus:ring-[#0e7c61]/40"
            />
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-semibold text-[#0F2A22]">
            Model
            <select value={gen.model} onChange={(e) => gen.setModel(e.target.value)} className="rounded-xl border border-[#cfe4d9] bg-white px-3 py-2 text-[14px] font-normal text-[#0F2A22] outline-none focus:ring-2 focus:ring-[#0e7c61]/40">
              {STUDIO_MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
          <p className="text-[12.5px] leading-[18px] text-[#5f7a6d]">
            Your key stays in this browser; uniDev never stores it. The AI is billed to your Anthropic account. No key yet?{" "}
            <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer" className="font-semibold text-[#0e7c61] underline">Create one</a>.
          </p>
    </>
  );
}

/** The starter outline in the chat: six renamable screen names from a template, clearly not the AI's plan. */
function OutlineCard({ screens, edited, onChange, onReset }: { screens: string[]; edited: boolean; onChange: (i: number, v: string) => void; onReset: () => void }) {
  return (
    <section aria-labelledby="st-outline-title" className="rounded-[18px] border border-dashed border-[#bcd9cb] bg-white px-4 py-3">
      <h3 id="st-outline-title" className="text-[13px] font-bold text-[#0F2A22]">Starter outline · 6 screens</h3>
      <p className="mt-1 text-[12.5px] leading-[18px] text-[#5f7a6d]">
        A template for this kind of app, not your AI&rsquo;s plan yet. Rename any screen if you like; your AI makes the real plan when you generate.
      </p>
      <ol className="mt-2.5 flex flex-col gap-1.5">
        {screens.map((s, i) => (
          <li key={i} className="flex items-center gap-2">
            <span aria-hidden="true" className="w-4 shrink-0 text-right text-[12px] font-bold text-[#0e7c61]">{i + 1}</span>
            <label htmlFor={`st-outline-${i}`} className="sr-only">Screen {i + 1} name</label>
            <input
              id={`st-outline-${i}`}
              value={s}
              maxLength={OUTLINE_MAX}
              onChange={(e) => onChange(i, e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-[#dcebe3] bg-[#f7fbf9] px-2.5 py-1.5 text-[13.5px] text-[#0F2A22] outline-none focus:border-[#0e7c61] focus:ring-2 focus:ring-[#0e7c61]/25"
            />
          </li>
        ))}
      </ol>
      {edited && (
        <p className="mt-2 flex flex-wrap items-center gap-x-3 text-[12.5px] text-[#0e7c61]">
          Your screen names go to your AI with your idea.
          <button type="button" onClick={onReset} className="font-semibold text-[#8a3a00] hover:underline">Reset</button>
        </p>
      )}
    </section>
  );
}
