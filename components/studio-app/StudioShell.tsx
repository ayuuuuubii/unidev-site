"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RefApp } from "./launch";
import { useGeneration, type GenScreen, type Initial, type Target } from "./useGeneration";
import { STUDIO_MODELS } from "@/lib/studio/limits";
import { withOs, withScript } from "./frame-html";
import { SharePanel } from "./SharePanel";
import { CreditsPanel } from "./CreditsPanel";
import { useAttachment } from "./useAttachment";
import type { Attachment } from "./launch";
import { LINES, useLoopState } from "./Loop";
import { Friend } from "../showcase/Loop3D";
import { Geist } from "next/font/google";
import { useReference } from "./useReference";
import { AttachMenu } from "./AttachMenu";
import { CopyText, exportFlow, Sheet, SourceView, Voice } from "./WorkspaceTools";
import { draftNames, draftSource } from "./wireframes";
import { useBoardMotion } from "./useBoardMotion";
import { ArrowUp, ChevronDown, ChevronLeft, ChevronRight, CodeXml, Download, Hand,
  Maximize, Minus, MousePointer2, Play, Plus, Redo2, RotateCcw, Share2, Undo2, X, Layers2, Smartphone, Info } from "lucide-react";
import "./studio-app.css";
import "./workspace.css";

const geist = Geist({ subsets:["latin"], display:"swap" });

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
const APP_SCREENS = draftNames;
const INNER_H = SCREEN_H - 14;
const NL = String.fromCharCode(10);
const DOC_SCALE = INNER_H / 844;

function frames(ref: RefApp | null, app: GenScreen[], own: Attachment | null = null): Frame[] {
  const out: Frame[] = [];
  if (own) out.push({ id: "ref-own", label: own.kind === "video" ? "Your reference · video frame" : "Your reference", group: "ref", src: `data:${own.mediaType};base64,${own.data}` });
  if (ref) {
    ["cover", "1", "2", "3"].forEach((n, i) =>
      out.push({ id: `ref-${n}`, label: `${ref.name} · ${["Home", "Screen 2", "Screen 3", "Screen 4"][i]}`, group: "ref", src: `/previews/${ref.slug}/${n}.webp` }),
    );
  }
  if (app.length) app.forEach((s) => out.push({ id: `app-${s.id}`, label: s.title, group: "app", html: s.html, draft: s.draft, working: s.working }));
  else APP_SCREENS.forEach((l) => out.push({ id: `app-${l}`, label: l, group: "app" }));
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

export function StudioShell({ prompt, refApp: originalRef, onClose, initial }: { prompt: string; refApp: RefApp | null; onClose?: () => void; initial?: Initial }) {
  const board = useRef<HTMLDivElement>(null);
  const [os, setOs] = useState<OS>("ios");
  const [view, setView] = useState({ x: 0, y: 0, k: 0.6 });
  const [animate, setAnimate] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const [panel,setPanel]=useState<"Code"|"Preview"|"Share"|"Credits"|null>(null);
  const [hand,setHand]=useState(false);
  const [replay,setReplay]=useState(0);
  const [redoNotes,setRedoNotes]=useState<string[]>([]);
  const [activeRef,removeRef]=useReference();
  const refApp=initial?originalRef:activeRef;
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
  const [att,removeAtt] = useAttachment();
  const own = initial ? null : att;
  const placed = layout(frames(refApp, gen.screens, own));
  const width = (placed.at(-1)?.x ?? 0) + SCREEN_W;

  const working=gen.busy||gen.state==="running";
  const active=gen.screens.find(s=>s.draft||s.working) ?? (working ? gen.screens.find(s=>!s.html) : undefined);
  const brief=[prompt,...notes].join(NL);
  const isDraft=!saved && !working && !gen.screens.length;
  useBoardMotion(root,active ? "app-"+active.id : "",replay,isDraft);
  useEffect(()=>{
    const box=feed.current;
    if(box && (notes.length||gen.chat.length||gen.steps.length)) box.scrollTop=box.scrollHeight;
  },[notes.length,gen.chat.length,gen.steps.length]);
  function changeNotes(list:string[]) {
    setNotes(list);
    try {sessionStorage.setItem("studio-prompt",[prompt,...list].join(NL));} catch {}
  }
  function historyStep(redo:boolean) {
    if(saved){clearSelection();void (redo ? gen.redo() : gen.undo());return;}
    const last=(redo?redoNotes:notes).at(-1);
    if(!last)return;
    setRedoNotes(redo?redoNotes.slice(0,-1):[...redoNotes,last]);
    changeNotes(redo?[...notes,last]:notes.slice(0,-1));
  }
  const firstApp=Number(placed.find(f=>f.group==="app")?.x??0);
  // Fit every screen in the board.
  const fit = useCallback(() => {
    const el = board.current;
    if (!el) return;
    const { width: bw, height: bh } = el.getBoundingClientRect();
    const k = Math.max(.12,Math.min((bw - 72) / width, (bh - 185) / SCREEN_H, 1));
    setAnimate(true);
    // On a narrow board the whole row would be unreadable: show the first screens of the customer's app at a
    // readable size instead, and let them pan for the rest.
    if (bw < 670 && k < .33) {
      const kk = Math.max(.18,Math.min(.95, (bh - 150) / SCREEN_H));
      const first = firstApp;
      setView({ k: kk, x: 20 - first * kk, y: (bh - SCREEN_H * kk) / 2 - 3 });
      return;
    }
    setView({ k, x: (bw - width * k) / 2, y: (bh - SCREEN_H * k) / 2 - 2 });
  }, [width,firstApp]);

  useEffect(() => {
    const observer=new ResizeObserver(fit);
    observer.observe(board.current!);
    return () => observer.disconnect();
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
      if ((e.target as HTMLElement).closest(".ws-dock")) return;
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
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !panel) clearSelection(); };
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
    const k = Math.max(.18, Math.min(1, (bh - 154) / SCREEN_H));
    if (sel !== f.id) clearPick();
    setSel(f.id);
    setAnimate(true);
    setView({ k, x: bw / 2 - (f.x + SCREEN_W / 2) * k, y: (bh - SCREEN_H * k) / 2 - 2 });
  };

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button,.ws-dock,.ws-board-title")) return;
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
    if (!t || working) return;
    // A saved app: the message is a change request for the AI (it needs the key, asked for in the chat).
    if (saved) {
      if (gen.busy || !KEY_RE.test(gen.apiKey.trim())) return;
      setDraft("");
      void gen.edit(t, target, targetLabel || undefined);
      clearPick();
      return;
    }
    changeNotes([...notes,t]);
    setRedoNotes([]);
    setDraft("");
    setReplay(r=>r+1);
  };

  const android = os === "android";

  const jump=(direction:number)=>{
    const at=placed.findIndex(f=>f.id===sel);
    open(placed[at<0?(direction>0?0:placed.length-1):(at+direction+placed.length)%placed.length]);
  };
  const historyButtons=(<div className="ws-history">
            <button type="button" aria-label="Undo" title="Undo" disabled={saved?!gen.canUndo:working||!notes.length} onClick={()=>historyStep(false)}><Undo2/></button>
            <button type="button" aria-label="Redo" title="Redo" disabled={saved?!gen.canRedo:working||!redoNotes.length} onClick={()=>historyStep(true)}><Redo2/></button>
          </div>);
  const [returned,setReturned]=useState(false);
  useEffect(()=>{
    if(!gen.me?.signedIn || initial) return;
    let pending=false;
    try {
      pending=sessionStorage.getItem("unidev:loop-return")==="1";
      sessionStorage.removeItem("unidev:loop-return");
    } catch {}
    if(!pending) return;
    const start=window.setTimeout(()=>setReturned(true),350);
    const stop=window.setTimeout(()=>setReturned(false),2250);
    return ()=>{clearTimeout(start);clearTimeout(stop);};
  },[gen.me?.signedIn,initial]);
  const displayPose=returned&&!working?"victory":draft && !working?"thinking":loop;
  return (
    <div ref={root} className={`st st-workspace ${geist.className}`}>
      <header className="st-in ws-top">
        <div className="ws-identity">
          <Link href="/studio" aria-label="Back to Studio" onClick={e=>{if(onClose){e.preventDefault();onClose();}}}>
            <Image unoptimized src="/home/logo.png" alt="" width={24} height={24} /> <b>uniDev Studio</b>
          </Link>
          <span>/</span><strong>{gen.appName||"Untitled app"}</strong>
          {historyButtons}
        </div>
        <div className="ws-platform" role="group" aria-label="Platform" data-android={android}>
          {(["ios","android"] as const).map(o=><button type="button" aria-pressed={os===o} key={o} onClick={()=>setOs(o)}>{o==="ios"?"iPhone":"Android"}</button>)}
        </div>
        <div className="ws-actions">
          {saved && <button aria-label="Credits" title="Credits and licences" onClick={()=>setPanel("Credits")}><Info/></button>}
          {saved?<Link aria-label="Preview" title="Preview" href={`/studio/p/${gen.projectId}/play`}><Play/><span>Preview</span></Link>:
            <button aria-label="Preview" title="Preview wireframes" disabled={!isDraft} onClick={()=>setPanel("Preview")}><Play/><span>Preview</span></button>}
          <button aria-label="Code" title="View source" onClick={()=>setPanel("Code")}><CodeXml/><span>Code</span></button>
          <button aria-label="Share" title="Share" onClick={()=>setPanel("Share")}><Share2/><span>Share</span></button>
          {saved?<a className="ws-primary" aria-label="Export" title="Export ZIP" href={`/api/studio/export/${gen.projectId}`} download><Download/><span>Export</span></a>:
            <button aria-label="Export" disabled={!isDraft} className="ws-primary" title="Export wireframes as SVG" onClick={exportFlow}><Download/><span>Export</span></button>}
        </div>
      </header>
      {panel && <Sheet title={panel==="Code"?(gen.screens.length?"Screen code":"Wireframe SVG"):panel==="Preview"?"Wireframe preview":panel==="Share"&&!saved?"Share your brief":panel} close={()=>setPanel(null)}>
        {panel==="Credits"?<CreditsPanel projectId={gen.projectId}/>:
          panel==="Share"?(saved?<SharePanel projectId={gen.projectId} initial={gen.shareId}/>:<div className="ws-brief">
            <p>Copy your idea and notes. A live preview link will be available once you generate the app.</p>
            <pre>{brief}</pre><CopyText value={brief} label="Copy brief"/></div>):
          <SourceView screens={gen.screens} selected={sel} preview={panel==="Preview"} android={android}/>}
      </Sheet>}
      <div className="ws-main">
        <aside aria-label="Chat" className="st-in ws-chat">
          <div className="ws-status">
            <div className="ws-home"><div className="ws-actor"><Friend pose={displayPose}/></div></div>
            <div><strong>Parresseux <i/></strong><p role="status">{draft&&!working?"Listening…":LINES[loop]}</p></div>
            {historyButtons}
          </div>
          <div ref={feed} className="ws-feed">
            <div className="ws-user">{prompt}</div>
            <UniMessage gen={gen} refApp={refApp} onGenerate={() => gen.generate(brief,refApp?.id??null,own)} />
            {notes.map((n,i)=><div key={i} className="ws-user">{n}</div>)}
            {notes.length>0&&!saved&&!working&&<small>Added to your brief</small>}
            {gen.chat.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="ws-user">{m.text}</div>
              ) : (
                <Bubble key={i}><p role={m.error ? "alert" : undefined} className={m.error ? "rounded-xl bg-[#fff1e8] px-3 py-2 text-[#8a3a00]" : undefined}>{m.text}</p></Bubble>
              ),
            )}
            {gen.busy && gen.steps.length > 0 && (
              <Bubble>
                <ol className="flex flex-col gap-1.5">
                  {gen.steps.map((t, i) => (
                    <li key={i} className="flex items-center gap-2">
                      {i === gen.steps.length - 1 ? <span aria-hidden="true" className="st-spin size-3.5 shrink-0 rounded-full border-2 border-[#6043d6] border-t-transparent" /> : <span aria-hidden="true" className="text-[#6043d6]">✓</span>}
                      {t}
                    </li>
                  ))}
                </ol>
              </Bubble>
            )}
          </div>
          {saved && selScreen && <div className="ws-selection"><span>Editing {targetLabel}</span><button aria-label="Clear selection" onClick={()=>pick?clearPick():clearSelection()}><X/></button></div>}
          <form onSubmit={send} className="ws-compose">
            {!saved && (refApp||own) && <div className="ws-selection"><span>{refApp?.name ?? "Your "+own?.kind}</span>
              <button type="button" disabled={working} aria-label="Remove reference" onClick={refApp?removeRef:removeAtt}><X/></button></div>}
            <textarea id="st-chat" rows={2} value={draft} disabled={working}
              aria-label={saved?"Ask for a change":"Add details to your idea"}
              placeholder={saved?(selScreen?"Describe a change to this selection…":"Ask for a change or a new page…"):"Add details, colours or a style…"}
              onChange={e=>setDraft(e.target.value)}
              onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit();}}}/>
            <div className="ws-compose-actions">
              {!saved && !working && <AttachMenu up/>}
              <label className="ws-model">
                <span>{STUDIO_MODELS.find(m=>m.id===gen.model)?.label.split(" (")[0]??"Model"}</span><ChevronDown/>
                <select aria-label="AI model" value={gen.model} disabled={working} onChange={e=>gen.setModel(e.target.value)}>
                  {STUDIO_MODELS.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
              </label>
              {!working && <Voice append={words=>setDraft(d=>[d,words].filter(Boolean).join(" "))}/>}
              <button className="ws-send" type="submit" disabled={!draft.trim()||working||(saved&&!KEY_RE.test(gen.apiKey.trim()))} aria-label={saved?"Send":"Add to brief"}><ArrowUp/></button>
            </div>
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
          <div className="ws-board-title">
            <div><Layers2/><strong>{saved?"App flow":isDraft?"Wireframes":"Designing"}</strong><span>{gen.screens.length||6} screens</span></div>
            {isDraft && <button title="Replay LOOP’s tour" aria-label="Replay LOOP’s tour" onClick={()=>setReplay(r=>r+1)}><RotateCcw/>Replay</button>}
          </div>
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, transition: animate ? "transform .6s cubic-bezier(.2,.8,.2,1)" : "none" }}
          >
            {placed.map((f, i) => {
              const firstOfGroup = i === 0 || placed[i - 1]!.group !== f.group;
              const live = Boolean(f.draft) || Boolean(f.working);
              // The selected screen of a saved app takes clicks itself (element picking); the others open on click.
              const picking = !hand && saved && !gen.busy && sel === f.id && Boolean(f.html) && !live;
              return (
                <div key={f.id} data-app-screen={f.group==="app"?f.id:undefined} className="absolute ws-unit"
                  style={{ left: f.x, top: f.y, width: SCREEN_W }}>
                  <div className="ws-label" style={{transform:`scale(${1/view.k})`,width:SCREEN_W*view.k}}>
                    <Smartphone/><span>{firstOfGroup&&f.group==="ref"?"Reference":f.label}</span>
                    {live && <i title={f.html && !f.draft ? "Updating" : "Designing"}/>}
                  </div>
                  <div data-selected={sel===f.id}
                    className={`st-frame relative block w-full overflow-hidden bg-[#111] p-[7px] transition-[border-radius,box-shadow] duration-500 ${android?"rounded-[30px]":"rounded-[40px]"} ${live?"st-live":""}`}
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
                        <Image unoptimized draggable={false} src={draftSource(f.label)} width={222} height={497} alt="" className="size-full"/>
                      )}
                      {!f.html && !f.draft && <span aria-hidden="true" className={`absolute left-1/2 z-10 -translate-x-1/2 rounded-full bg-black ${android ? "top-2.5 size-2.5" : "top-2 h-[18px] w-[70px]"}`} />}
                    </span>
                    {!picking && !hand && <button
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

          <div className="ws-dock" role="group" aria-label="Canvas tools">
            <button title="Select" aria-label="Select" aria-pressed={!hand} onClick={()=>setHand(false)}><MousePointer2/></button>
            <button title="Pan" aria-label="Pan" aria-pressed={hand} onClick={()=>setHand(true)}><Hand/></button>
            <span/>
            <button title="Zoom out" aria-label="Zoom out" onClick={()=>{setAnimate(true);zoomAt(.8);}}><Minus/></button>
            <output>{Math.round(view.k*100)}%</output>
            <button title="Zoom in" aria-label="Zoom in" onClick={()=>{setAnimate(true);zoomAt(1.25);}}><Plus/></button>
            <button title="Fit to view" aria-label="Fit to view" onClick={()=>{clearSelection();fit();}}><Maximize/></button>
            <span/>
            <button title="Previous screen" aria-label="Previous screen" onClick={()=>jump(-1)}><ChevronLeft/></button>
            <button title="Next screen" aria-label="Next screen" onClick={()=>jump(1)}><ChevronRight/></button>
          </div>
        </section>
      </div>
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
const st=document.createElement("style");st.textContent="[data-uh]{outline:2px dashed #705cff!important;outline-offset:2px;cursor:pointer!important}[data-us]{outline:3px solid #705cff!important;outline-offset:2px}";document.head.appendChild(st);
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

const btn = "ws-primary";

/** uniDev's message in the chat: sign-up, the key form, the live steps or the result, depending on where the customer is. */
function UniMessage({ gen, refApp, onGenerate }: { gen: ReturnType<typeof useGeneration>; refApp: RefApp | null; onGenerate: () => void }) {
  const { me, state } = gen;
  function depart() {
    const actor=document.querySelector(".st-workspace .ws-actor");
    if(!actor)return;
    const rect=actor.getBoundingClientRect();
    try {
      sessionStorage.setItem("unidev:loop-entry", JSON.stringify([(rect.x+rect.width/2)/innerWidth,(rect.y+rect.height/2)/innerHeight,Date.now()]));
      sessionStorage.setItem("unidev:loop-return","1");
    } catch {}
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      actor.animate([{translate:"0 0"},{translate:"0 -24px"},{translate:"0 0"}],{duration:380,easing:"ease-out"});
    }
  }
  const ready = gen.screens.filter((s) => s.html).length;
  const keyOk = KEY_RE.test(gen.apiKey.trim());
  let body: React.ReactNode;

  if (!me) body = <p>One moment…</p>;
  else if (!me.signedIn)
    body = (
      <>
        <p>
          I&rsquo;ve laid out six starter screens{refApp?<> with <b>{refApp.name}</b> as a reference</>:null}. Tap one to take a closer look.
        </p>
        <p>Sign up to turn your brief into an app with your own AI key. Your first two generations are free on uniDev.</p>
        <div className="flex flex-wrap gap-2">
          <Link href="/register?next=%2Fstudio%2Fnew" onNavigate={depart} className={btn}>Create free account</Link>
          <Link href="/login?next=%2Fstudio%2Fnew" onNavigate={depart} className="rounded-full px-3 py-2 text-[14px] font-semibold text-[#6043d6] hover:text-[#17171a]">Sign in</Link>
        </div>
      </>
    );
  else if (state === "running")
    body = (
      <>
        <ol className="flex flex-col gap-1.5">
          {gen.steps.map((t, i) => (
            <li key={i} className="flex items-center gap-2">
              {i === gen.steps.length - 1 ? <span aria-hidden="true" className="st-spin size-3.5 shrink-0 rounded-full border-2 border-[#6043d6] border-t-transparent" /> : <span aria-hidden="true" className="text-[#6043d6]">✓</span>}
              {t}
            </li>
          ))}
        </ol>
        {gen.screens.length > 0 && <p className="text-[13px] font-semibold text-[#6043d6]">{ready} of {gen.screens.length} screens ready</p>}
        <p className="text-[13px] text-[#686774]">This takes a few minutes. Keep this tab open.</p>
      </>
    );
  else if (state === "done")
    body = (
      <>
        <p><b className="text-[#17171a]">{gen.appName}</b> is ready: {gen.screens.length} screens, for iPhone and Android. Click a screen to open it, or switch the platform at the top.</p>
        <p>Ask me for changes below. Each change is saved as a new version, and Undo brings back the one before. Changes are free.</p>
        {!keyOk && <KeyFields gen={gen} />}
        <p className="text-[13px] text-[#686774]">{me.left > 0 ? `${me.left} free generation${me.left === 1 ? "" : "s"} left.` : "No free generations left. Plans are coming soon."}</p>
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
            Got your idea{refApp ? <> and <b className="text-[#17171a]">{refApp.name}</b> as the reference</> : null}. Add your Anthropic API key and I&rsquo;ll design 6 screens for iPhone and Android.
          </p>
        )}
        <form onSubmit={(e) => { e.preventDefault(); if (keyOk) onGenerate(); }} className="flex flex-col gap-2.5">
          <KeyFields gen={gen} />
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={!keyOk} className={btn}>{state === "error" ? "Try again" : "Generate my app"}</button>
            <span className="text-[13px] font-semibold text-[#6043d6]">{me.left} of 2 free generations left</span>
          </div>
        </form>
      </>
    );

  return <Bubble>{body}</Bubble>;
}

const KEY_RE = /^sk-ant-[\w-]{20,}$/;

/** A message from uniDev in the chat. */
function Bubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="ws-assistant">
      <div aria-live="polite" className="ws-message">{children}</div>
    </div>
  );
}

/** The customer's Anthropic key and model. The key stays in this browser (localStorage) and goes with each request. */
function KeyFields({ gen }: { gen: ReturnType<typeof useGeneration> }) {
  return (
    <>
          <label className="flex flex-col gap-1 text-[13px] font-semibold text-[#17171a]">
            Anthropic API key
            <input
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={gen.apiKey}
              onChange={(e) => gen.setApiKey(e.target.value)}
              placeholder="sk-ant-…"
              className="rounded-xl border border-[#dddce6] bg-white px-3 py-2 text-[14px] font-normal text-[#17171a] outline-none focus:ring-2 focus:ring-[#6043d6]/40"
            />
          </label>
          <p className="text-[12.5px] leading-[18px] text-[#686774]">
            Your key stays in this browser; uniDev never stores it. The AI is billed to your Anthropic account. No key yet?{" "}
            <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer" className="font-semibold text-[#6043d6] underline">Create one</a>.
          </p>
    </>
  );
}
