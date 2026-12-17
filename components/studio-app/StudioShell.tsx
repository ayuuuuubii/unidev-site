"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  Hand,
  Layers,
  MessageSquare,
  Moon,
  MousePointer2,
  PanelLeft,
  PanelRight,
  Search,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import type { RefApp } from "./launch";
import { useGeneration, type GenScreen, type Initial, type Target } from "./useGeneration";
import { STUDIO_KEY_RE } from "@/lib/studio/limits";
import { withOs, withScript } from "./frame-html";
import { SharePanel } from "./SharePanel";
import { BriefPanel } from "./BriefPanel";
import { CreditsPanel } from "./CreditsPanel";
import { TokensPanel } from "./TokensPanel";
import { useAttachment } from "./useAttachment";
import type { Attachment } from "./launch";
import { Loop, LoopPreload, useLoopState } from "./Loop";
import { OUTLINE_MAX, outlineLine, readOutline, saveOutline, starterOutline } from "./outline";
import { StudioCommandPalette, type CommandItem, type StudioTheme } from "./StudioCommandPalette";
import { StudioInspector } from "./StudioInspector";
import { ScreenWireframe } from "./ScreenWireframe";
import "./studio-app.css";

gsap.registerPlugin(useGSAP);

type OS = "ios" | "android";
type Tool = "select" | "hand";
type LeftTab = "chat" | "screens";
type Frame = { id: string; label: string; group: "ref" | "app"; outlineIndex?: number; src?: string; html?: string; draft?: string; working?: boolean };
type Pick = { frame: string; path: string; label: string; tag: string; html: string };

const SCREEN_W = 236;
const SCREEN_H = Math.round(SCREEN_W * (2532 / 1170));
const GAP = 56;
const GROUP_GAP = 140;
const APP_SCREENS = ["Welcome", "Home", "Browse", "Detail", "Checkout", "Profile"];
const INNER_H = SCREEN_H - 14;
const NL = String.fromCharCode(10);
const DOC_SCALE = INNER_H / 844;
const MOOD_CHIPS = ["Obsidian Dark", "Minimal", "Editorial", "Glassmorphic"];

function frames(ref: RefApp | null, app: GenScreen[], own: Attachment | null, outline: string[]): Frame[] {
  const out: Frame[] = [];
  if (own) out.push({ id: "ref-own", label: own.kind === "video" ? "Your reference · video frame" : "Your reference", group: "ref", src: `data:${own.mediaType};base64,${own.data}` });
  if (ref) {
    ["cover", "1", "2", "3"].forEach((n, i) =>
      out.push({ id: `ref-${n}`, label: `${ref.name} · ${["Home", "Screen 2", "Screen 3", "Screen 4"][i]}`, group: "ref", src: `/previews/${ref.slug}/${n}.webp` }),
    );
  }
  if (app.length) app.forEach((s) => out.push({ id: `app-${s.id}`, label: s.title, group: "app", html: s.html, draft: s.draft, working: s.working }));
  else outline.forEach((l, i) => out.push({ id: `app-o${i}`, label: l.trim() || APP_SCREENS[i]!, group: "app", outlineIndex: i }));
  return out;
}

function layout(list: Frame[]) {
  let x = 0;
  return list.map((f, i) => {
    if (i > 0) x += SCREEN_W + (list[i - 1]!.group !== f.group ? GROUP_GAP : GAP);
    return { ...f, x, y: 0 };
  });
}

export function StudioShell({ prompt, refApp, onClose, initial }: { prompt: string; refApp: RefApp | null; onClose?: () => void; initial?: Initial }) {
  const shellRef = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);

  const [theme, setTheme] = useState<StudioTheme>("dark");
  const [os, setOs] = useState<OS>("ios");
  const [tool, setTool] = useState<Tool>("select");
  const [spacePan, setSpacePan] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [leftOpen, setLeftOpen] = useState(true);
  const [leftTab, setLeftTab] = useState<LeftTab>("chat");
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });

  const [view, setView] = useState({ x: 0, y: 0, k: 0.6 });
  const viewRef = useRef(view);
  useEffect(() => { viewRef.current = view; }, [view]);
  const camTween = useRef<gsap.core.Tween | null>(null);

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

  const template = useMemo(() => starterOutline(prompt, refApp?.id ?? null), [prompt, refApp?.id]);
  const [outline, setOutlineState] = useState<string[]>(() => readOutline(prompt) ?? template);
  const setOutline = (i: number, v: string) => {
    const next = outline.map((s, k) => (k === i ? v.slice(0, OUTLINE_MAX) : s));
    setOutlineState(next);
    saveOutline(prompt, outlineLine(next, template) ? next : null);
  };
  const resetOutline = () => { setOutlineState(template); saveOutline(prompt, null); };
  // Start from an idea, or from the customer's website (website -> app). A link typed as the idea opens website mode.
  const promptSite = /^(https?:\/\/)?(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(prompt.trim()) ? prompt.trim() : "";
  const [source, setSource] = useState<"idea" | "site">(promptSite ? "site" : "idea");
  const [site, setSite] = useState(promptSite);
  const siteOk = /^(https?:\/\/)?(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(site.trim());
  const fromSite = source === "site";
  const outlining = !saved && !gen.screens.length && gen.state !== "running";
  const canGenerate = !saved && Boolean(gen.me?.signedIn) && (fromSite ? Boolean(gen.me?.site) : (gen.me?.left ?? 0) > 0) && (gen.state === "idle" || gen.state === "error");
  const start = () => gen.generate(fromSite ? `Turn my website into a mobile app: ${site.trim()}` : brief(), fromSite ? null : refApp?.id ?? null, fromSite ? null : own, fromSite ? site.trim() : null);

  const brief = () => {
    const base = [prompt, ...notes].join(NL);
    const line = outlineLine(outline, template);
    return line && base.length + line.length + 1 <= 4000 ? `${base}${NL}${line}` : base;
  };

  const placed = useMemo(() => layout(frames(refApp, gen.screens, own, outline)), [refApp, gen.screens, own, outline]);
  const appFrames = useMemo(() => placed.filter((f) => f.group === "app"), [placed]);
  const width = (placed.at(-1)?.x ?? 0) + SCREEN_W;

  const selectedPlaced = useMemo(() => placed.find((f) => f.id === sel) ?? null, [placed, sel]);
  const selectedAppIndex = useMemo(() => appFrames.findIndex((f) => f.id === sel), [appFrames, sel]);

  // Safe visible area accounting for floating islands (Figma UI3 style).
  const getSafeInsets = useCallback(() => {
    const isDesktop = typeof window !== "undefined" && window.innerWidth >= 768;
    const leftPad = isDesktop && leftOpen ? 364 : 28;
    const rightPad = isDesktop && inspectorOpen ? 304 : 28;
    const topPad = 92;
    const bottomPad = 96;
    return { leftPad, rightPad, topPad, bottomPad };
  }, [inspectorOpen, leftOpen]);

  const glideTo = useCallback((target: { x: number; y: number; k: number }, duration = 0.55) => {
    camTween.current?.kill();
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || duration <= 0) {
      setView(target);
      return;
    }
    const proxy = { ...viewRef.current };
    camTween.current = gsap.to(proxy, {
      x: target.x,
      y: target.y,
      k: target.k,
      duration,
      ease: "power3.out",
      onUpdate: () => setView({ x: proxy.x, y: proxy.y, k: proxy.k }),
    });
  }, []);

  // GSAP mount choreography (respects prefers-reduced-motion).
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".st-top", { y: -14, opacity: 0, duration: 0.45, ease: "power3.out" });
        gsap.from(".st-left-island", { x: -18, opacity: 0, duration: 0.48, delay: 0.05, ease: "power3.out" });
        gsap.from(".st-dock", { y: 18, opacity: 0, duration: 0.48, delay: 0.12, ease: "power3.out" });
        gsap.from(".st-artboard", { y: 24, opacity: 0, duration: 0.55, stagger: 0.05, delay: 0.08, ease: "power3.out", clearProps: "transform,opacity" });
      });
    },
    { scope: shellRef },
  );

  // GSAP pop for contextual floating selection pill.
  useGSAP(
    () => {
      if (!sel) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(".st-sel-pill", { y: 8, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 0.25, ease: "power3.out" });
      });
    },
    { dependencies: [sel], scope: shellRef },
  );

  // Fit every screen inside the safe visible viewport between floating islands.
  const fit = useCallback((instant = false) => {
    const el = board.current;
    if (!el) return;
    const { width: bw, height: bh } = el.getBoundingClientRect();
    const { leftPad, rightPad, topPad, bottomPad } = getSafeInsets();
    const availW = Math.max(240, bw - leftPad - rightPad);
    const availH = Math.max(240, bh - topPad - bottomPad);
    const k = Math.min((availW - 48) / width, (availH - 40) / SCREEN_H, 0.92);
    if (k < 0.34) {
      const kk = Math.min(0.88, (availH - 20) / SCREEN_H);
      const first = placed.find((f) => f.group === "app")?.x ?? 0;
      glideTo({ k: kk, x: leftPad + 24 - first * kk, y: topPad + (availH - SCREEN_H * kk) / 2 }, instant ? 0 : 0.55);
      return;
    }
    glideTo({ k, x: leftPad + (availW - width * k) / 2, y: topPad + (availH - SCREEN_H * k) / 2 }, instant ? 0 : 0.55);
  }, [getSafeInsets, glideTo, placed, width]);

  useEffect(() => {
    fit(true);
    const onResize = () => fit(true);
    addEventListener("resize", onResize);
    return () => {
      removeEventListener("resize", onResize);
      camTween.current?.kill();
    };
  }, [fit]);

  const zoomAt = useCallback((factor: number, px?: number, py?: number, smooth = false) => {
    const el = board.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const { leftPad, rightPad, topPad, bottomPad } = getSafeInsets();
    const cx = px ?? leftPad + (r.width - leftPad - rightPad) / 2;
    const cy = py ?? topPad + (r.height - topPad - bottomPad) / 2;
    const v = viewRef.current;
    const k = Math.min(2, Math.max(0.18, v.k * factor));
    const next = { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k };
    if (smooth) glideTo(next, 0.32);
    else {
      camTween.current?.kill();
      setView(next);
    }
  }, [getSafeInsets, glideTo]);

  const zoomToOneHundred = useCallback(() => {
    const el = board.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const { leftPad, rightPad, topPad, bottomPad } = getSafeInsets();
    const cx = leftPad + (r.width - leftPad - rightPad) / 2;
    const cy = topPad + (r.height - topPad - bottomPad) / 2;
    const v = viewRef.current;
    const k = 1;
    glideTo({ k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k }, 0.45);
  }, [getSafeInsets, glideTo]);

  useEffect(() => {
    const el = board.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camTween.current?.kill();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > Math.abs(e.deltaX) * 2) {
        zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top, false);
      } else {
        setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const clearPick = useCallback(() => {
    if (pick) docs.current.get(pick.frame)?.contentWindow?.postMessage({ uni: "clear" }, "*");
    setPick(null);
  }, [pick]);

  const clearSelection = useCallback(() => {
    clearPick();
    setSel(null);
  }, [clearPick]);

  // Focus a screen right into the middle of the visible safe area between floating islands.
  const open = useCallback((f: { id: string; x: number }) => {
    const el = board.current;
    if (!el) return;
    const { width: bw, height: bh } = el.getBoundingClientRect();
    const { leftPad, rightPad, topPad, bottomPad } = getSafeInsets();
    const availW = Math.max(240, bw - leftPad - rightPad);
    const availH = Math.max(240, bh - topPad - bottomPad);
    const k = Math.min(0.95, (availH - 48) / SCREEN_H);
    if (sel !== f.id) clearPick();
    setSel(f.id);
    glideTo({ k, x: leftPad + availW / 2 - (f.x + SCREEN_W / 2) * k, y: topPad + (availH - SCREEN_H * k) / 2 + 10 }, 0.55);
  }, [clearPick, getSafeInsets, glideTo, sel]);

  const stepScreen = useCallback((dir: -1 | 1) => {
    if (!appFrames.length) return;
    const cur = selectedAppIndex >= 0 ? selectedAppIndex : dir === 1 ? -1 : 0;
    const nextIdx = (cur + dir + appFrames.length) % appFrames.length;
    const target = appFrames[nextIdx];
    if (target) open(target);
  }, [appFrames, open, selectedAppIndex]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data as { uni?: string; [k: string]: unknown } | null;
      if (!d || typeof d.uni !== "string") return;
      const entry = [...docs.current.entries()].find(([, el]) => el.contentWindow === e.source);
      if (!entry) return;
      const [frame, el] = entry;
      if (d.uni === "pick" && typeof d.path === "string") {
        setPick({ frame, path: d.path.slice(0, 600), label: String(d.label ?? "").slice(0, 80), tag: String(d.tag ?? "").slice(0, 20), html: String(d.html ?? "").slice(0, 1500) });
        setInspectorOpen(true);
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
        camTween.current?.kill();
        if (d.ctrl || Math.abs(dy) > Math.abs(dx) * 2) zoomAt(Math.exp(-dy * 0.0015), px, py, false);
        else setView((v) => ({ ...v, x: v.x - dx, y: v.y - dy }));
      }
    };

    const isTyping = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
        return;
      }
      if (e.key === "Escape") {
        if (cmdOpen) setCmdOpen(false);
        else clearSelection();
        return;
      }
      if (isTyping(e.target)) return;

      if (e.code === "Space") {
        e.preventDefault();
        setSpacePan(true);
      } else if (e.key.toLowerCase() === "v" && !e.metaKey && !e.ctrlKey) {
        setTool("select");
      } else if (e.key.toLowerCase() === "h" && !e.metaKey && !e.ctrlKey) {
        setTool("hand");
      } else if (e.shiftKey && e.key === "!") {
        e.preventDefault();
        clearSelection();
        fit();
      } else if (e.shiftKey && (e.key === ")" || e.key === "0")) {
        e.preventDefault();
        zoomToOneHundred();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepScreen(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepScreen(-1);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpacePan(false);
    };

    addEventListener("message", onMsg);
    addEventListener("keydown", onKeyDown);
    addEventListener("keyup", onKeyUp);
    return () => {
      removeEventListener("message", onMsg);
      removeEventListener("keydown", onKeyDown);
      removeEventListener("keyup", onKeyUp);
    };
  }, [clearSelection, cmdOpen, fit, stepScreen, zoomAt, zoomToOneHundred]);

  const selScreen = saved && sel?.startsWith("app-") ? gen.screens.find((s) => `app-${s.id}` === sel && s.html) : undefined;
  const target: Target | undefined = selScreen
    ? { screenId: selScreen.id, element: pick && pick.frame === sel ? { path: pick.path, label: pick.label, tag: pick.tag, html: pick.html } : undefined }
    : undefined;
  const targetLabel = selScreen ? `${selScreen.title}${target?.element ? ` › ${kindOf(target.element.tag)}${target.element.label ? ` “${target.element.label}”` : ""}` : ""}` : "";

  const isHandMode = tool === "hand" || spacePan;

  const onDown = (e: React.PointerEvent) => {
    if (!isHandMode && (e.target as HTMLElement).closest("[data-frame]")) return;
    camTween.current?.kill();
    drag.current = { x: e.clientX, y: e.clientY, vx: viewRef.current.x, vy: viewRef.current.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const b = board.current?.getBoundingClientRect();
    if (b) {
      const v = viewRef.current;
      setCursor({
        x: Math.round((e.clientX - b.left - v.x) / v.k),
        y: Math.round((e.clientY - b.top - v.y) / v.k),
      });
    }
    const d = drag.current;
    if (d) setView((v) => ({ ...v, x: d.vx + e.clientX - d.x, y: d.vy + e.clientY - d.y }));
  };
  const onUp = () => { drag.current = null; };

  const submitMessage = (raw: string) => {
    const t = raw.trim();
    if (!t) return;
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

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    submitMessage(draft);
  };

  const focusComposerWith = (text: string) => {
    setLeftOpen(true);
    setLeftTab("chat");
    setDraft(text);
    requestAnimationFrame(() => chatInputRef.current?.focus());
  };

  const commandItems: CommandItem[] = [
    ...(canGenerate
      ? [{
          id: "generate",
          label: gen.state === "error" ? "Retry app generation" : "Generate my app",
          category: "Actions" as const,
          icon: "generate" as const,
          run: start,
        }]
      : []),
    ...appFrames.map((f, idx) => ({
      id: `jump-${f.id}`,
      label: `Jump to screen ${String(idx + 1).padStart(2, "0")}: ${f.label}`,
      category: "Screens" as const,
      icon: "screen" as const,
      run: () => open(f),
    })),
    { id: "theme", label: theme === "dark" ? "Switch to Studio Light theme" : "Switch to Obsidian Dark theme", category: "Workspace", icon: "theme", run: () => setTheme((t) => (t === "dark" ? "light" : "dark")) },
    { id: "fit", label: "Fit all screens in view", category: "Canvas", shortcut: "⇧1", icon: "fit", run: () => { clearSelection(); fit(); } },
    { id: "zoom-100", label: "Zoom to 100%", category: "Canvas", shortcut: "⇧0", icon: "zoom-in", run: zoomToOneHundred },
    { id: "zoom-in", label: "Zoom in", category: "Canvas", shortcut: "+", icon: "zoom-in", run: () => zoomAt(1.25, undefined, undefined, true) },
    { id: "zoom-out", label: "Zoom out", category: "Canvas", shortcut: "−", icon: "zoom-out", run: () => zoomAt(1 / 1.25, undefined, undefined, true) },
    { id: "grid", label: showGrid ? "Hide canvas dot grid" : "Show canvas dot grid", category: "Canvas", icon: "grid", run: () => setShowGrid((g) => !g) },
    { id: "tool-select", label: "Switch to Select tool", category: "Canvas", shortcut: "V", icon: "select", run: () => setTool("select") },
    { id: "tool-hand", label: "Switch to Hand pan tool", category: "Canvas", shortcut: "H", icon: "hand", run: () => setTool("hand") },
    { id: "os-toggle", label: `Switch device to ${os === "ios" ? "Android" : "iPhone"}`, category: "Workspace", icon: "os", run: () => setOs((o) => (o === "ios" ? "android" : "ios")) },
    { id: "toggle-left", label: leftOpen ? "Hide AI Copilot island" : "Show AI Copilot island", category: "Workspace", icon: "left", run: () => setLeftOpen((v) => !v) },
    { id: "toggle-right", label: inspectorOpen ? "Hide Right Inspector" : "Show Right Inspector", category: "Workspace", icon: "right", run: () => setInspectorOpen((v) => !v) },
    ...(saved && gen.canUndo
      ? [{ id: "undo", label: "Undo last change", category: "Actions" as const, icon: "undo" as const, run: () => void gen.undo() }]
      : []),
  ];

  const dark = theme === "dark";
  const android = os === "android";

  const islandClass = dark
    ? "border-white/[0.11] bg-[#121218]/78 text-[#FAFAFA] backdrop-blur-2xl backdrop-saturate-[160%] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.12),inset_1px_0_0_rgba(255,255,255,0.05)]"
    : "border-black/[0.08] bg-white/84 text-[#111114] backdrop-blur-2xl backdrop-saturate-[160%] shadow-[0_20px_54px_-20px_rgba(15,23,42,0.2),0_0_0_1px_rgba(25,24,27,0.06),inset_0_1px_0_rgba(255,255,255,0.95)]";

  return (
    <div
      ref={shellRef}
      className={`st relative h-full w-full overflow-hidden select-none ${dark ? "bg-[#09090B] text-[#FAFAFA]" : "bg-[#F4F4F6] text-[#111114]"}`}
    >
      {/* Full-Bleed Infinite Canvas */}
      <section
        ref={board}
        aria-label="Board"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className={`absolute inset-0 touch-none overflow-hidden ${
          dark
            ? showGrid
              ? "st-obs-grid"
              : "st-obs-clean"
            : showGrid
              ? "st-light-grid"
              : "st-light-clean"
        } ${isHandMode ? "cursor-grab active:cursor-grabbing" : "cursor-default"}`}
      >
        <div
          className="absolute left-0 top-0 origin-top-left will-change-transform"
          style={{ transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.k})` }}
        >
          {placed.map((f, i) => {
            const firstOfGroup = i === 0 || placed[i - 1]!.group !== f.group;
            const live = Boolean(f.draft) || Boolean(f.working);
            const isSelected = sel === f.id;
            const picking = !isHandMode && saved && !gen.busy && isSelected && Boolean(f.html) && !live;
            const screenNum = f.group === "app" ? String(appFrames.findIndex((x) => x.id === f.id) + 1).padStart(2, "0") : "";

            return (
              <div key={f.id} className="st-artboard absolute" style={{ left: f.x, top: f.y, width: SCREEN_W }}>
                {firstOfGroup && (
                  <div className="absolute -top-[76px] left-0 flex items-center gap-2.5 whitespace-nowrap">
                    <span className={`text-[11px] font-extrabold uppercase tracking-[0.12em] ${dark ? "text-[#F0B860]" : "text-[#8A5300]"}`}>
                      {f.group === "ref" ? `Reference · ${refApp?.name}` : gen.screens.length ? "Generated App" : "App Flow"}
                    </span>
                    <span className={`text-[11.5px] font-medium ${dark ? "text-[#71717A]" : "text-[#71717A]"}`}>
                      · {f.group === "app" ? `${appFrames.length} screens` : "Reference"} · {android ? "Android" : "iOS 18"}
                    </span>
                  </div>
                )}

                {/* Contextual Floating Action Pill above active phone (inverse-scaled so it stays crisp at any zoom) */}
                {isSelected && (
                  <div
                    data-frame
                    style={{ transform: `translateX(-50%) scale(${1 / Math.max(view.k, 0.45)})`, transformOrigin: "bottom center" }}
                    className={`st-sel-pill absolute -top-[44px] left-1/2 z-30 flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11.5px] font-semibold backdrop-blur-md ${
                      dark
                        ? "border-[#E8A850]/70 bg-[#181820]/95 text-white shadow-[0_12px_30px_-8px_rgba(232,168,80,0.5)]"
                        : "border-[#8A5300]/30 bg-[#111114] text-white shadow-[0_12px_30px_-8px_rgba(15,23,42,0.45)]"
                    }`}
                  >
                    <span className="max-w-[110px] truncate font-bold">{screenNum ? `${screenNum} ${f.label}` : f.label}</span>
                    <span className="opacity-35">·</span>
                    <button
                      type="button"
                      onClick={() => { setInspectorOpen(true); focusComposerWith(saved ? `Refine ${f.label}: ` : `For ${f.label} screen: `); }}
                      className="font-bold text-[#F5CF8E] hover:text-white"
                    >
                      Ask AI
                    </button>
                    <span className="opacity-35">·</span>
                    <button type="button" onClick={() => setInspectorOpen(true)} className="text-white/80 hover:text-white">
                      Inspect
                    </button>
                    <button
                      type="button"
                      aria-label="Clear selection"
                      onClick={clearSelection}
                      className="ml-0.5 flex size-4 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                    >
                      <X className="size-2.5" />
                    </button>
                  </div>
                )}

                {/* Artboard Label + Hover Dimension Badge */}
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <p className={`flex min-w-0 items-center gap-2 truncate text-[12.5px] tracking-[-0.01em] transition-colors ${
                    isSelected
                      ? dark ? "font-bold text-[#F5CF8E]" : "font-bold text-[#8A5300]"
                      : dark ? "font-medium text-[#A1A1AA]" : "font-medium text-[#52525B]"
                  }`}>
                    {screenNum && <span className="font-mono text-[11px] opacity-60">{screenNum}</span>}
                    <span className="truncate">{f.label}</span>
                    {live && (
                      <span className="flex items-center gap-1.5 rounded-full bg-[#E8A850]/20 px-2 py-0.5 text-[10.5px] font-bold text-[#F5CF8E]">
                        <span aria-hidden="true" className="st-dot size-1.5 rounded-full bg-[#F0B860]" />
                        {f.html && !f.draft ? "Updating" : "Designing"}
                      </span>
                    )}
                  </p>
                  {isSelected && (
                    <span className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold tabular-nums ${
                      dark ? "border-[#E8A850]/40 bg-[#3A2A10]/70 text-[#F5CF8E]" : "border-[#8A5300]/25 bg-[#FFF4DF] text-[#8A5300]"
                    }`}>
                      390×844
                    </span>
                  )}
                </div>

                {/* Titanium Phone Frame with Hardware Side Buttons */}
                <div className="relative">
                  {/* Hardware Buttons (Titanium Rim) */}
                  <span aria-hidden="true" className={`absolute -left-[2.5px] top-[76px] h-[22px] w-[3px] rounded-l-sm ${dark ? "bg-[#32323D]" : "bg-[#27272A]"}`} />
                  <span aria-hidden="true" className={`absolute -left-[2.5px] top-[110px] h-[36px] w-[3px] rounded-l-sm ${dark ? "bg-[#32323D]" : "bg-[#27272A]"}`} />
                  <span aria-hidden="true" className={`absolute -left-[2.5px] top-[154px] h-[36px] w-[3px] rounded-l-sm ${dark ? "bg-[#32323D]" : "bg-[#27272A]"}`} />
                  <span aria-hidden="true" className={`absolute -right-[2.5px] top-[122px] h-[48px] w-[3px] rounded-r-sm ${dark ? "bg-[#32323D]" : "bg-[#27272A]"}`} />

                  <div
                    className={`st-frame relative block w-full overflow-hidden p-[7px] transition-[border-radius,box-shadow,transform] duration-300 ${
                      android ? "rounded-[30px]" : "rounded-[42px]"
                    } ${
                      dark ? "bg-gradient-to-b from-[#2A2A34] via-[#18181F] to-[#131318]" : "bg-gradient-to-b from-[#27272E] via-[#18181B] to-[#111114]"
                    } ${
                      live
                        ? "st-live-violet"
                        : isSelected
                          ? "shadow-[0_0_0_2.5px_#E8A850,0_0_48px_-4px_rgba(232,168,80,0.55),0_34px_68px_-22px_rgba(0,0,0,0.85)]"
                          : dark
                            ? "shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_30px_60px_-24px_rgba(0,0,0,0.88)] hover:shadow-[0_0_0_1.5px_rgba(240,184,96,0.6),0_34px_66px_-22px_rgba(0,0,0,0.92)]"
                            : "shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_26px_54px_-26px_rgba(15,23,42,0.45)] hover:shadow-[0_0_0_2px_rgba(138,83,0,0.45),0_30px_60px_-24px_rgba(15,23,42,0.5)]"
                    }`}
                    style={{ height: SCREEN_H }}
                  >
                    <span className={`relative block size-full overflow-hidden transition-[border-radius] duration-500 ${
                      android ? "rounded-[24px]" : "rounded-[35px]"
                    } ${dark ? "bg-[#0D0D12]" : "bg-white"}`}>
                      {f.src ? (
                        <Image src={f.src} alt="" fill sizes="240px" unoptimized={f.src.startsWith("data:")} className={f.id === "ref-own" ? "object-contain bg-white" : "object-cover"} />
                      ) : f.draft ? (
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
                        <ScreenWireframe
                          label={f.label}
                          index={typeof f.outlineIndex === "number" ? f.outlineIndex : i}
                          dark={dark}
                          android={android}
                        />
                      )}
                      {!f.html && !f.draft && (
                        <span
                          aria-hidden="true"
                          className={`absolute left-1/2 z-10 -translate-x-1/2 rounded-full bg-black shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] ${android ? "top-3 size-2.5" : "top-2.5 h-[16px] w-[62px]"}`}
                        />
                      )}
                    </span>
                    {!picking && (
                      <button
                        type="button"
                        data-frame
                        onClick={() => { if (!isHandMode) open(f); }}
                        aria-label={`Open ${f.label}`}
                        aria-pressed={isSelected}
                        className={`st-open absolute inset-0 z-20 ${isHandMode ? "pointer-events-none" : "cursor-pointer"} ${android ? "rounded-[30px]" : "rounded-[42px]"}`}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Floating Chrome Layer (Pointer-Events-None wrapper so canvas pans cleanly everywhere around islands) */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {/* 1. Floating Topbar Island */}
        <header className={`st-top pointer-events-auto absolute inset-x-3 top-3 flex h-[48px] items-center justify-between gap-2 rounded-2xl border px-3 backdrop-blur-xl ${islandClass}`}>
          {/* Brand + Breadcrumb + Status */}
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setLeftOpen((v) => !v)}
              aria-label={leftOpen ? "Hide sidebar" : "Show sidebar"}
              className={`flex size-8 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                leftOpen
                  ? dark ? "border-[#323240] bg-[#1C1C24] text-white" : "border-black/10 bg-[#F4F4F6] text-[#111114]"
                  : dark ? "border-transparent text-[#71717A] hover:bg-[#1A1A22] hover:text-white" : "border-transparent text-[#6E6E77] hover:bg-black/5"
              }`}
            >
              <PanelLeft className="size-4" />
            </button>
            <Link href="/" onClick={(e) => { if (onClose) { e.preventDefault(); onClose(); } }} className="flex items-center gap-2 pr-1">
              <span className="flex size-6 items-center justify-center rounded-lg bg-gradient-to-br from-[#E8A850] to-[#F2B95E] text-[12px] font-black text-[#0E0E12] shadow-[0_4px_12px_-2px_rgba(232,168,80,0.65)]">
                U
              </span>
              <span className="whitespace-nowrap text-[13.5px] font-bold tracking-[-0.02em]">uniDev Studio</span>
            </Link>
            <span className={`hidden sm:inline ${dark ? "text-[#3F3F46]" : "text-black/20"}`}>/</span>
            <span className={`hidden max-w-[140px] truncate text-[13px] font-medium sm:inline ${dark ? "text-[#A1A1AA]" : "text-[#52525B]"}`}>
              {gen.appName || "Untitled app"}
            </span>
            <span className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold lg:inline-flex ${
              dark ? "border-white/10 bg-[#181820] text-[#D4D4D8]" : "border-black/8 bg-[#F4F4F6] text-[#3F3F46]"
            }`}>
              <span className="size-1.5 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981]" />
              {saved ? `Live · ${gen.screens.length} screens` : `Draft · ${appFrames.length} screens`}
            </span>
          </div>

          {/* Center: Device Switcher + Command K */}
          <div className="flex items-center gap-2">
            <div role="group" aria-label="Platform" className={`flex rounded-xl border p-0.5 ${dark ? "border-[#262630] bg-[#0B0B0E]" : "border-black/8 bg-[#F4F4F6]"}`}>
              {(["ios", "android"] as const).map((o) => (
                <button
                  key={o}
                  type="button"
                  aria-pressed={os === o}
                  onClick={() => setOs(o)}
                  className={`rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition-all ${
                    os === o
                      ? dark ? "bg-[#23232E] text-white shadow-xs" : "bg-white text-[#111114] shadow-xs"
                      : dark ? "text-[#71717A] hover:text-[#D4D4D8]" : "text-[#6E6E77] hover:text-[#111114]"
                  }`}
                >
                  {o === "ios" ? "iPhone" : "Android"}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className={`hidden items-center gap-2 rounded-xl border px-3 py-1.5 text-[11.5px] font-medium transition-colors md:flex ${
                dark
                  ? "border-[#262630] bg-[#0B0B0E] text-[#71717A] hover:border-[#E8A850]/60 hover:text-[#FAFAFA]"
                  : "border-black/8 bg-[#F4F4F6] text-[#6E6E77] hover:border-[#8A5300]/40 hover:text-[#111114]"
              }`}
            >
              <Search className="size-3.5" />
              <span>Commands…</span>
              <kbd className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${dark ? "bg-[#1C1C24] text-[#D4D4D8]" : "bg-white text-[#111114]"}`}>Ctrl K</kbd>
            </button>
          </div>

          {/* Right: Saved tools + Theme + Inspector + Generate */}
          <div className="flex items-center gap-1.5">
            {saved && (
              <div className="flex items-center gap-1">
                <Link href={`/studio/p/${gen.projectId}/play`} className={`rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${dark ? "text-[#D4D4D8] hover:bg-[#1E1E26]" : "text-[#3F3F46] hover:bg-black/5"}`}>
                  Preview
                </Link>
                <div className="relative">
                  <button type="button" aria-expanded={tokening} onClick={() => { setTokening((v) => !v); setCrediting(false); setSharing(false); }} className={`rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${dark ? "text-[#D4D4D8] hover:bg-[#1E1E26]" : "text-[#3F3F46] hover:bg-black/5"}`}>
                    Tokens
                  </button>
                  {tokening && (
                    <div role="dialog" aria-label="Tokens" className="absolute right-0 top-11 z-40 w-[320px] rounded-2xl border border-[#dcebe3] bg-white p-4 text-[#0F2A22] shadow-2xl">
                      <TokensPanel key={`${gen.projectId}-${gen.chat.length}-${gen.screens.map((x) => x.html?.length ?? 0).join(".")}`} projectId={gen.projectId} />
                    </div>
                  )}
                </div>
                <div className="relative">
                  <button type="button" aria-expanded={crediting} onClick={() => { setCrediting((v) => !v); setSharing(false); setTokening(false); }} className={`rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${dark ? "text-[#D4D4D8] hover:bg-[#1E1E26]" : "text-[#3F3F46] hover:bg-black/5"}`}>
                    Credits
                  </button>
                  {crediting && (
                    <div role="dialog" aria-label="Credits and licences" className="absolute right-0 top-11 z-40 w-[320px] rounded-2xl border border-[#dcebe3] bg-white p-4 text-[#0F2A22] shadow-2xl">
                      <CreditsPanel key={`${gen.projectId}-${gen.screens.map((x) => x.html?.length ?? 0).join(".")}`} projectId={gen.projectId} />
                    </div>
                  )}
                </div>
                <div className="relative">
                  <button type="button" aria-expanded={sharing} onClick={() => { setSharing((v) => !v); setCrediting(false); setTokening(false); }} className={`rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${dark ? "text-[#D4D4D8] hover:bg-[#1E1E26]" : "text-[#3F3F46] hover:bg-black/5"}`}>
                    Share
                  </button>
                  {sharing && (
                    <div role="dialog" aria-label="Open on your phone" className="absolute right-0 top-11 z-40 w-[280px] rounded-2xl border border-[#dcebe3] bg-white p-4 text-[#0F2A22] shadow-2xl">
                      <SharePanel projectId={gen.projectId} initial={gen.shareId} />
                    </div>
                  )}
                </div>
                <button type="button" onClick={() => void gen.undo()} disabled={!gen.canUndo} className={`rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors disabled:opacity-35 ${dark ? "text-[#D4D4D8] hover:bg-[#1E1E26]" : "text-[#3F3F46] hover:bg-black/5"}`}>
                  Undo
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              title={dark ? "Switch to Studio Light" : "Switch to Obsidian Dark"}
              className={`flex size-8 items-center justify-center rounded-xl border transition-colors ${
                dark ? "border-[#272732] bg-[#18181E] text-[#A1A1AA] hover:text-white" : "border-black/8 bg-[#F4F4F6] text-[#52525B] hover:text-[#111114]"
              }`}
            >
              {dark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setInspectorOpen((v) => !v)}
              aria-pressed={inspectorOpen}
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11.5px] font-semibold transition-all ${
                inspectorOpen
                  ? dark ? "border-[#E8A850] bg-[#3A2A10] text-[#F5CF8E]" : "border-[#8A5300] bg-[#FFF4DF] text-[#8A5300]"
                  : dark ? "border-[#272732] bg-[#18181E] text-[#D4D4D8] hover:border-[#3F3F50]" : "border-black/8 bg-[#F4F4F6] text-[#3F3F46] hover:border-black/20"
              }`}
            >
              <PanelRight className="size-3.5" />
              <span className="hidden sm:inline">Inspector</span>
            </button>

            {canGenerate && (
              <button
                type="button"
                onClick={start}
                className="hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E8A850] to-[#D4892A] px-3.5 py-1.5 text-[12px] font-bold text-[#0E0E12] shadow-[0_6px_20px_-4px_rgba(232,168,80,0.65)] transition-all hover:brightness-110 active:scale-[0.98] sm:flex"
              >
                <Sparkles className="size-3.5" />
                {gen.state === "error" ? "Try again" : "Generate app"}
              </button>
            )}
          </div>
        </header>

        {/* 2. Floating Left Copilot & Screens Island */}
        {leftOpen && (
          <aside
            aria-label="Copilot and screens"
            className={`st-left-island pointer-events-auto absolute bottom-3 left-3 top-[68px] flex w-[340px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-2xl border backdrop-blur-xl ${islandClass}`}
          >
            {/* Header + Tabs */}
            <div className={`border-b px-3.5 pb-2.5 pt-2 ${dark ? "border-[#22222A]" : "border-black/8"}`}>
              <div className={dark ? "st-loop-dark" : ""}>
                <Loop state={loop} className="px-0.5 py-0.5" />
                <LoopPreload />
              </div>
              <div role="tablist" aria-label="Workspace panels" className={`mt-2 grid grid-cols-2 gap-1 rounded-xl border p-1 ${dark ? "border-[#22222A] bg-[#0B0B0E]" : "border-black/8 bg-[#F4F4F6]"}`}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={leftTab === "chat"}
                  onClick={() => setLeftTab("chat")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[12px] font-bold transition-all ${
                    leftTab === "chat"
                      ? dark ? "bg-[#22222C] text-white shadow-xs" : "bg-white text-[#111114] shadow-xs"
                      : dark ? "text-[#71717A] hover:text-[#D4D4D8]" : "text-[#6E6E77] hover:text-[#111114]"
                  }`}
                >
                  <MessageSquare className="size-3.5" />
                  AI Chat
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={leftTab === "screens"}
                  onClick={() => setLeftTab("screens")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[12px] font-bold transition-all ${
                    leftTab === "screens"
                      ? dark ? "bg-[#22222C] text-white shadow-xs" : "bg-white text-[#111114] shadow-xs"
                      : dark ? "text-[#71717A] hover:text-[#D4D4D8]" : "text-[#6E6E77] hover:text-[#111114]"
                  }`}
                >
                  <Layers className="size-3.5" />
                  Screens ({appFrames.length})
                </button>
              </div>
            </div>

            {leftTab === "screens" ? (
              <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-3">
                <div className="flex items-center justify-between px-1 pb-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#71717A]">App Artboards</p>
                  {outlining && Boolean(outlineLine(outline, template)) && (
                    <button type="button" onClick={resetOutline} className={`text-[11px] font-semibold hover:underline ${dark ? "text-[#F0B860]" : "text-[#8A5300]"}`}>
                      Reset
                    </button>
                  )}
                </div>
                {appFrames.map((f, idx) => {
                  const active = sel === f.id;
                  const live = Boolean(f.draft) || Boolean(f.working);
                  return (
                    <div
                      key={f.id}
                      className={`group flex items-center gap-2 rounded-xl border p-2 transition-all ${
                        active
                          ? dark ? "border-[#E8A850] bg-[#3A2A10]/50" : "border-[#8A5300] bg-[#FFF4DF]"
                          : dark ? "border-[#23232C] bg-[#17171D] hover:border-[#343442]" : "border-black/8 bg-[#F8F8FA] hover:border-black/20"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => open(f)}
                        className={`flex size-6 shrink-0 items-center justify-center rounded-lg font-mono text-[10.5px] font-bold ${
                          active ? "bg-[#E8A850] text-[#0E0E12]" : dark ? "bg-[#23232E] text-[#A1A1AA]" : "bg-white text-[#52525B]"
                        }`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </button>
                      {outlining && typeof f.outlineIndex === "number" ? (
                        <input
                          value={outline[f.outlineIndex] ?? ""}
                          maxLength={OUTLINE_MAX}
                          onFocus={() => setSel(f.id)}
                          onChange={(e) => setOutline(f.outlineIndex!, e.target.value)}
                          aria-label={`Screen ${idx + 1} name`}
                          className="min-w-0 flex-1 bg-transparent text-[12.5px] font-semibold outline-none"
                        />
                      ) : (
                        <button type="button" onClick={() => open(f)} className="min-w-0 flex-1 truncate text-left text-[12.5px] font-semibold">
                          {f.label}
                        </button>
                      )}
                      {live ? (
                        <span className="size-2 shrink-0 rounded-full bg-[#F0B860]" />
                      ) : (
                        <button
                          type="button"
                          onClick={() => open(f)}
                          className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold opacity-0 transition-opacity group-hover:opacity-100 ${
                            dark ? "bg-[#252532] text-[#F5CF8E]" : "bg-white text-[#8A5300]"
                          }`}
                        >
                          Focus
                        </button>
                      )}
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => { clearSelection(); fit(); }}
                  className={`mt-2 rounded-xl border border-dashed py-2 text-[11.5px] font-semibold transition-colors ${
                    dark ? "border-[#323240] text-[#A1A1AA] hover:border-[#E8A850] hover:text-white" : "border-black/15 text-[#52525B] hover:border-[#8A5300] hover:text-[#111114]"
                  }`}
                >
                  Fit all screens on canvas
                </button>
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3.5">
                <div className="ml-auto flex max-w-[88%] flex-col items-end gap-1.5">
                  {prompt !== "A new app" && !(fromSite && prompt.trim() === site.trim()) && (
                    <p className="rounded-2xl rounded-br-[5px] bg-gradient-to-br from-[#E8A850] to-[#D4892A] px-3.5 py-2.5 text-[13px] font-medium leading-[19px] text-[#0E0E12] shadow-[0_8px_20px_-8px_rgba(232,168,80,0.6)]">
                      {prompt}
                    </p>
                  )}
                  {refApp && <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${dark ? "bg-[#3A2A10] text-[#F5CF8E]" : "bg-[#FFF4DF] text-[#8A5300]"}`}>Ref: {refApp.name}</span>}
                  {own && <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${dark ? "bg-[#3A2A10] text-[#F5CF8E]" : "bg-[#FFF4DF] text-[#8A5300]"}`}>Ref: your {own.kind === "video" ? "video" : "image"}</span>}
                </div>
                {notes.map((n, i) => (
                  <p key={i} className="ml-auto max-w-[88%] rounded-2xl rounded-br-[5px] bg-gradient-to-br from-[#E8A850] to-[#D4892A] px-3.5 py-2.5 text-[13px] font-medium leading-[19px] text-[#0E0E12]">
                    {n}
                  </p>
                ))}
                {outlining && (
                  <SourcePicker dark={dark} source={source} onSource={setSource} site={site} onSite={setSite} siteOk={siteOk} open={Boolean(gen.me?.site)} signedIn={Boolean(gen.me?.signedIn)} onGo={() => canGenerate && siteOk && start()} />
                )}
                {outlining && !fromSite && (
                  <OutlineCard
                    dark={dark}
                    screens={outline}
                    edited={Boolean(outlineLine(outline, template))}
                    onChange={setOutline}
                    onReset={resetOutline}
                    onSelectScreen={(idx) => {
                      const targetFrame = appFrames[idx];
                      if (targetFrame) open(targetFrame);
                    }}
                  />
                )}
                <UniMessage gen={gen} refApp={refApp} dark={dark} />
                {gen.chat.map((m, i) =>
                  m.role === "user" ? (
                    <p key={i} className="ml-auto max-w-[88%] rounded-2xl rounded-br-[5px] bg-gradient-to-br from-[#E8A850] to-[#D4892A] px-3.5 py-2.5 text-[13px] font-medium leading-[19px] text-[#0E0E12]">{m.text}</p>
                  ) : (
                    <Bubble key={i} dark={dark}><p role={m.error ? "alert" : undefined} className={m.error ? "rounded-lg bg-red-500/15 px-2.5 py-1.5 text-red-400" : undefined}>{m.text}</p></Bubble>
                  ),
                )}
                {gen.busy && gen.steps.length > 0 && (
                  <Bubble dark={dark}>
                    <ol className="flex flex-col gap-1.5">
                      {gen.steps.map((t, i) => (
                        <li key={i} className="flex items-center gap-2">
                          {i === gen.steps.length - 1 ? <span aria-hidden="true" className="st-spin size-3 shrink-0 rounded-full border-2 border-[#F0B860] border-t-transparent" /> : <span aria-hidden="true" className="text-[#10B981]">✓</span>}
                          {t}
                        </li>
                      ))}
                    </ol>
                  </Bubble>
                )}

                {!gen.busy && !(fromSite && !saved) && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {MOOD_CHIPS.map((mood) => (
                      <button
                        key={mood}
                        type="button"
                        onClick={() => focusComposerWith(saved ? `Make this look more ${mood.toLowerCase()}` : `${mood} visual direction`)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          dark
                            ? "border-[#272732] bg-[#18181E] text-[#A1A1AA] hover:border-[#E8A850] hover:text-white"
                            : "border-black/10 bg-[#F4F4F6] text-[#52525B] hover:border-[#8A5300] hover:text-[#111114]"
                        }`}
                      >
                        + {mood}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Footer CTA + Composer */}
            <div className={`border-t p-3 ${dark ? "border-[#22222A]" : "border-black/8"}`}>
              {canGenerate && (
                <div className={`mb-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                  dark ? "border-[#E8A850]/40 bg-[#3A2A10]/50" : "border-[#8A5300]/20 bg-[#FFF4DF]"
                }`}>
                  <span className={`text-[11.5px] font-semibold ${dark ? "text-[#F5CF8E]" : "text-[#6E4200]"}`}>{fromSite ? "Website → app" : gen.me?.pro ? `uniDev Pro · ${gen.me.left} left this month` : `${gen.me?.left} of 2 free left`}</span>
                  <button type="button" onClick={start} disabled={fromSite && !siteOk} className={btn}>
                    {gen.state === "error" ? "Try again" : fromSite ? "Design my app" : "Generate my app"}
                  </button>
                </div>
              )}
              {saved && (
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11.5px] text-[#71717A]">Prefer your own agent?</span>
                  <button type="button" aria-haspopup="dialog" onClick={() => setBriefing(true)} className={`rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold ${dark ? "border-[#2D2D38] bg-[#18181E] text-[#E4E4E7] hover:border-[#E8A850]" : "border-black/10 bg-white text-[#111114]"}`}>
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
              {saved && selScreen && (
                <div className="mb-2 flex items-center gap-1.5">
                  <span className={`flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${dark ? "bg-[#3A2A10] text-[#F5CF8E]" : "bg-[#FFF4DF] text-[#6E4200]"}`}>
                    <span className="truncate">Editing: {targetLabel}</span>
                    <button type="button" aria-label="Clear selection" onClick={() => (pick ? clearPick() : clearSelection())} className="hover:opacity-75">×</button>
                  </span>
                </div>
              )}
              <form
                onSubmit={send}
                className={`flex items-center gap-2 rounded-xl border py-1.5 pl-3 pr-1.5 transition-colors ${
                  dark
                    ? "border-[#2D2D38] bg-[#0B0B0E] focus-within:border-[#E8A850]"
                    : "border-black/12 bg-[#F8F8FA] focus-within:border-[#8A5300]"
                }`}
              >
                <label htmlFor="st-chat" className="sr-only">{saved ? "Ask for a change" : "Add details to your idea"}</label>
                <input
                  ref={chatInputRef}
                  id="st-chat"
                  value={draft}
                  disabled={gen.busy || (saved && !KEY_RE.test(gen.apiKey.trim()))}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={saved && !KEY_RE.test(gen.apiKey.trim()) ? "Add your Claude key in Settings" : saved ? (selScreen ? `Change ${target?.element ? "this element" : selScreen.title}…` : "Ask for a change…") : "Describe mood, colours, or edits…"}
                  className={`min-w-0 flex-1 bg-transparent text-[13px] outline-none ${dark ? "text-white placeholder:text-[#71717A]" : "text-[#111114] placeholder:text-[#8A8A94]"}`}
                />
                <button
                  type="submit"
                  aria-label={saved ? "Send" : "Add"}
                  disabled={gen.busy}
                  className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#E8A850] to-[#D4892A] text-[#0E0E12] transition-transform hover:brightness-110 active:scale-95 disabled:opacity-40"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
                </button>
              </form>
            </div>
          </aside>
        )}

        {/* 3. Floating Right Contextual Inspector Island */}
        <StudioInspector
          open={inspectorOpen}
          onClose={() => setInspectorOpen(false)}
          theme={theme}
          os={os}
          onOsChange={setOs}
          selectedLabel={selectedPlaced?.label ?? null}
          selectedIndex={selectedAppIndex}
          totalScreens={appFrames.length}
          canRename={Boolean(outlining && selectedPlaced && typeof selectedPlaced.outlineIndex === "number")}
          onRename={(val) => {
            if (selectedPlaced && typeof selectedPlaced.outlineIndex === "number") {
              setOutline(selectedPlaced.outlineIndex, val);
            }
          }}
          pickedElement={pick && pick.frame === sel ? { tag: pick.tag, label: pick.label } : null}
          onClearPick={clearPick}
          onQuickRefine={(text) => {
            if (saved && KEY_RE.test(gen.apiKey.trim()) && !gen.busy) submitMessage(text);
            else focusComposerWith(text);
          }}
          saved={saved}
          busy={gen.busy}
        />

        {/* 4. Bottom-Center Figma/Framer Floating Dock */}
        <div
          className={`st-dock pointer-events-auto absolute bottom-3 left-1/2 flex ${leftOpen && inspectorOpen ? "md:left-[calc(50%+168px)] xl:left-[calc(50%+30px)]" : leftOpen ? "md:left-[calc(50%+168px)]" : inspectorOpen ? "xl:left-[calc(50%-138px)]" : ""} max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 rounded-full border p-1.5 text-[12px] font-semibold backdrop-blur-xl ${islandClass}`}
        >
          <button
            type="button"
            aria-pressed={!isHandMode}
            onClick={() => setTool("select")}
            title="Select tool (V)"
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-all ${
              !isHandMode
                ? "bg-[#E8A850] text-[#0E0E12] shadow-[0_4px_14px_-2px_rgba(232,168,80,0.6)]"
                : dark ? "text-[#A1A1AA] hover:bg-[#1E1E26] hover:text-white" : "text-[#52525B] hover:bg-black/5"
            }`}
          >
            <MousePointer2 className="size-3.5" />
            <span className="hidden md:inline">Select</span>
          </button>
          <button
            type="button"
            aria-pressed={isHandMode}
            onClick={() => setTool("hand")}
            title="Hand pan tool (H or hold Space)"
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-all ${
              isHandMode
                ? "bg-[#E8A850] text-[#0E0E12] shadow-[0_4px_14px_-2px_rgba(232,168,80,0.6)]"
                : dark ? "text-[#A1A1AA] hover:bg-[#1E1E26] hover:text-white" : "text-[#52525B] hover:bg-black/5"
            }`}
          >
            <Hand className="size-3.5" />
            <span className="hidden md:inline">Hand</span>
          </button>

          <span aria-hidden="true" className={`mx-1 h-4 w-px ${dark ? "bg-[#2A2A35]" : "bg-black/10"}`} />

          <button
            type="button"
            aria-pressed={showGrid}
            onClick={() => setShowGrid((g) => !g)}
            title="Toggle dot grid"
            className={`flex size-8 items-center justify-center rounded-full transition-colors ${
              showGrid
                ? dark ? "bg-[#3A2A10] text-[#F5CF8E]" : "bg-[#FFF4DF] text-[#8A5300]"
                : dark ? "text-[#71717A] hover:bg-[#1E1E26]" : "text-[#6E6E77] hover:bg-black/5"
            }`}
          >
            <Grid3X3 className="size-3.5" />
          </button>

          <button type="button" aria-label="Zoom out" onClick={() => zoomAt(1 / 1.25, undefined, undefined, true)} className={`flex size-7 items-center justify-center rounded-full ${dark ? "hover:bg-[#1E1E26]" : "hover:bg-black/5"}`}>−</button>
          <button
            type="button"
            onClick={zoomToOneHundred}
            title="Zoom to 100% (Shift 0)"
            className={`w-11 rounded-full py-1 text-center tabular-nums ${dark ? "text-[#D4D4D8] hover:bg-[#1E1E26]" : "text-[#3F3F46] hover:bg-black/5"}`}
            aria-live="polite"
          >
            {Math.round(view.k * 100)}%
          </button>
          <button type="button" aria-label="Zoom in" onClick={() => zoomAt(1.25, undefined, undefined, true)} className={`flex size-7 items-center justify-center rounded-full ${dark ? "hover:bg-[#1E1E26]" : "hover:bg-black/5"}`}>+</button>
          <button type="button" onClick={() => { clearSelection(); fit(); }} title="Fit all screens (Shift 1)" className={`rounded-full px-2.5 py-1.5 ${dark ? "hover:bg-[#1E1E26]" : "hover:bg-black/5"}`}>
            Fit
          </button>

          {appFrames.length > 1 && (
            <>
              <span aria-hidden="true" className={`mx-0.5 hidden h-4 w-px sm:block ${dark ? "bg-[#2A2A35]" : "bg-black/10"}`} />
              <button type="button" aria-label="Previous screen" onClick={() => stepScreen(-1)} className={`hidden size-7 items-center justify-center rounded-full sm:flex ${dark ? "text-[#A1A1AA] hover:bg-[#1E1E26] hover:text-white" : "text-[#52525B] hover:bg-black/5"}`}>
                <ChevronLeft className="size-3.5" />
              </button>
              <button type="button" aria-label="Next screen" onClick={() => stepScreen(1)} className={`hidden size-7 items-center justify-center rounded-full sm:flex ${dark ? "text-[#A1A1AA] hover:bg-[#1E1E26] hover:text-white" : "text-[#52525B] hover:bg-black/5"}`}>
                <ChevronRight className="size-3.5" />
              </button>
            </>
          )}
        </div>

        {/* 5. Precision Canvas Telemetry Pill (Bottom-Right, hidden when Inspector is open) */}
        {!inspectorOpen && (
          <div className={`st-dock pointer-events-none absolute bottom-3 right-3 hidden items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[10.5px] font-semibold tabular-nums lg:flex ${islandClass}`}>
            <span className="text-[#71717A]">X</span>
            <span>{cursor.x}</span>
            <span className="opacity-25">·</span>
            <span className="text-[#71717A]">Y</span>
            <span>{cursor.y}</span>
          </div>
        )}
      </div>

      {/* Command Palette */}
      <StudioCommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} items={commandItems} theme={theme} />

      <style>{`
.st-obs-grid{background-color:#09090B;background-image:radial-gradient(rgba(255,255,255,.075) 1px,transparent 1px),radial-gradient(55% 45% at 55% 0%,rgba(232,168,80,.18),transparent 70%),radial-gradient(45% 45% at 85% 95%,rgba(212,137,42,.12),transparent 70%);background-size:22px 22px,100% 100%,100% 100%}
.st-obs-clean{background-color:#09090B;background-image:radial-gradient(55% 45% at 55% 0%,rgba(232,168,80,.14),transparent 70%)}
.st-light-grid{background-color:#F4F4F6;background-image:radial-gradient(rgba(17,17,20,.10) 1px,transparent 1px),radial-gradient(60% 50% at 55% 0%,rgba(232,168,80,.09),transparent 70%);background-size:22px 22px,100% 100%}
.st-light-clean{background-color:#F4F4F6;background-image:radial-gradient(60% 50% at 55% 0%,rgba(232,168,80,.07),transparent 70%)}
.st-loop-dark *{color:#FAFAFA!important}
.st ::-webkit-scrollbar{width:6px;height:6px}
.st ::-webkit-scrollbar-track{background:transparent}
.st ::-webkit-scrollbar-thumb{background:rgba(161,161,170,.22);border-radius:999px}
.st ::-webkit-scrollbar-thumb:hover{background:rgba(161,161,170,.38)}
.st *{scrollbar-width:thin;scrollbar-color:rgba(161,161,170,.22) transparent}
.st-open:focus-visible{outline:2.5px solid #F0B860;outline-offset:4px}
.st-doc{animation:st-in .45s ease-out}
@keyframes st-in{from{opacity:0}}
.st-spin{animation:st-rot .8s linear infinite}
.st-live-violet{box-shadow:0 0 0 2.5px #E8A850,0 0 42px 4px rgba(232,168,80,.45),0 30px 60px -24px rgba(0,0,0,.85);animation:st-glow-v 1.6s ease-in-out infinite}
@keyframes st-glow-v{50%{box-shadow:0 0 0 2.5px #F5CF8E,0 0 22px 0 rgba(232,168,80,.25),0 30px 60px -24px rgba(0,0,0,.85)}}
.st-dot{animation:st-blink 1s ease-in-out infinite}
@keyframes st-blink{50%{opacity:.3}}
@keyframes st-rot{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.st-doc,.st-spin,.st-live-violet,.st-dot{animation:none}.st *{transition:none!important}}
`}</style>
    </div>
  );
}

function draftDoc(raw: string) {
  return raw.replace(/^\s*```(?:html)?\s*/i, "");
}

function kindOf(tag: string) {
  if (tag === "button" || tag === "a") return tag === "a" ? "link" : "button";
  if (/^h[1-6]$/.test(tag)) return "heading";
  if (tag === "img" || tag === "svg") return "image";
  if (tag === "input" || tag === "select" || tag === "textarea") return "field";
  if (tag === "nav") return "navigation";
  return "element";
}

const PICKER = String.raw`<script>(()=>{let h=null,s=null;
const st=document.createElement("style");st.textContent="[data-uh]{outline:2px dashed #E8A850!important;outline-offset:2px;cursor:pointer!important}[data-us]{outline:3px solid #E8A850!important;outline-offset:2px}";document.head.appendChild(st);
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

/** Studio start: design from an idea, or from the customer's website (uniDev Pro). */
function SourcePicker({ dark, source, onSource, site, onSite, siteOk, open, signedIn, onGo }: { dark: boolean; source: "idea" | "site"; onSource: (s: "idea" | "site") => void; site: string; onSite: (v: string) => void; siteOk: boolean; open: boolean; signedIn: boolean; onGo: () => void }) {
  const tab = (on: boolean) => `flex-1 rounded-lg py-1.5 text-[12px] font-semibold transition-colors ${on ? (dark ? "bg-[#26262F] text-white" : "bg-white text-[#111114] shadow-sm") : dark ? "text-[#A1A1AA] hover:text-white" : "text-[#52525B] hover:text-[#111114]"}`;
  return (
    <div className={`flex flex-col gap-2.5 rounded-2xl border p-3 ${dark ? "border-[#22222A] bg-[#121217]" : "border-black/8 bg-[#FAFAFB]"}`}>
      <div role="tablist" aria-label="Start from" className={`flex gap-1 rounded-xl p-1 ${dark ? "bg-[#0B0B0E]" : "bg-[#EFEFF2]"}`}>
        <button type="button" role="tab" aria-selected={source === "idea"} onClick={() => onSource("idea")} className={tab(source === "idea")}>From an idea</button>
        <button type="button" role="tab" aria-selected={source === "site"} onClick={() => onSource("site")} className={tab(source === "site")}>
          From my website <span className={`ml-1 rounded px-1 py-px text-[9.5px] font-bold ${dark ? "bg-[#3A2A10] text-[#F5CF8E]" : "bg-[#FFF4DF] text-[#8A5300]"}`}>PRO</span>
        </button>
      </div>
      {source === "site" && (
        <>
          <label htmlFor="st-site" className={`text-[12px] font-semibold ${dark ? "text-[#E4E4E7]" : "text-[#111114]"}`}>Your website</label>
          <input
            id="st-site"
            value={site}
            onChange={(e) => onSite(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onGo(); } }}
            inputMode="url"
            autoComplete="url"
            placeholder="yourshop.com"
            className={`rounded-xl border px-3 py-2 text-[13px] outline-none transition-colors ${dark ? "border-[#2D2D38] bg-[#0B0B0E] text-white placeholder:text-[#71717A] focus:border-[#E8A850]" : "border-black/12 bg-white text-[#111114] placeholder:text-[#8A8A94] focus:border-[#8A5300]"}`}
          />
          {site.trim() && !siteOk && <p className="text-[11.5px] text-red-400">Enter a website address, like yourshop.com</p>}
          <p className={`text-[11.5px] leading-[17px] ${dark ? "text-[#A1A1AA]" : "text-[#52525B]"}`}>
            uniDev reads your brand, products and photos, then designs 6 screens for iPhone and Android.
          </p>
          {signedIn && !open && (
            <p className={`rounded-lg px-2.5 py-2 text-[11.5px] leading-[17px] ${dark ? "bg-[#3A2A10]/60 text-[#F5CF8E]" : "bg-[#FFF4DF] text-[#6E4200]"}`}>
              Website → app is part of uniDev Pro. <Link href="/pro" className="font-semibold underline">See Pro</Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}

const btn = "rounded-lg bg-gradient-to-r from-[#E8A850] to-[#D4892A] px-3.5 py-1.5 text-[12px] font-bold text-[#0E0E12] shadow-[0_6px_16px_-4px_rgba(232,168,80,0.6)] transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45";
const KEY_SETTINGS = "/account/settings#studio";
const KEY_RE = STUDIO_KEY_RE;

function UniMessage({ gen, refApp, dark }: { gen: ReturnType<typeof useGeneration>; refApp: RefApp | null; dark: boolean }) {
  const { me, state } = gen;
  const ready = gen.screens.filter((s) => s.html).length;
  const keyOk = KEY_RE.test(gen.apiKey.trim());
  const ref = refApp ? <>, with <b className={dark ? "text-white" : "text-[#111114]"}>{refApp.name}</b> as the reference</> : null;
  let body: React.ReactNode;

  if (!me) body = <p>One moment…</p>;
  else if (!me.signedIn)
    body = (
      <>
        <p>Got your idea{ref}. Create a free account to design it — your first 2 apps are free.</p>
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <Link href="/register?next=%2Fstudio%2Fnew" className={btn}>Create free account</Link>
          <Link href="/login?next=%2Fstudio%2Fnew" className={`rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold ${dark ? "text-[#F5CF8E] hover:text-white" : "text-[#8A5300] hover:text-[#111114]"}`}>Sign in</Link>
        </div>
      </>
    );
  else if (state === "running")
    body = (
      <>
        <ol className="flex flex-col gap-1.5">
          {gen.steps.map((t, i) => (
            <li key={i} className="flex items-center gap-2">
              {i === gen.steps.length - 1 ? <span aria-hidden="true" className="st-spin size-3 shrink-0 rounded-full border-2 border-[#F0B860] border-t-transparent" /> : <span aria-hidden="true" className="text-[#10B981]">✓</span>}
              {t}
            </li>
          ))}
        </ol>
        {gen.screens.length > 0 && <p className={`text-[12px] font-semibold ${dark ? "text-[#F5CF8E]" : "text-[#8A5300]"}`}>{ready} of {gen.screens.length} screens ready</p>}
      </>
    );
  else if (state === "done")
    body = (
      <>
        <p><b className={dark ? "text-white" : "text-[#111114]"}>{gen.appName}</b> is ready: {gen.screens.length} screens. Click any artboard to inspect.</p>
        {keyOk ? (
          <p>Ask for edits below. Undo restores the previous version.</p>
        ) : (
          <p>To edit, add your Claude key in <Link href={KEY_SETTINGS} className={`font-semibold underline ${dark ? "text-[#F0B860]" : "text-[#8A5300]"}`}>Settings</Link>.</p>
        )}
      </>
    );
  else if (me.left <= 0) body = <p>You&rsquo;ve used your 2 free apps. <Link href="/pro" className={`font-semibold underline ${dark ? "text-[#F0B860]" : "text-[#8A5300]"}`}>uniDev Pro</Link> gives you more, and turns your website into an app.</p>;
  else if (state === "error") body = <p role="alert" className="rounded-lg bg-red-500/15 px-2.5 py-1.5 text-red-400">{gen.error}</p>;
  else body = <p>Got your idea{ref}. I&rsquo;ll design 6 cohesive screens for iPhone &amp; Android.</p>;

  return <Bubble dark={dark}>{body}</Bubble>;
}

function Bubble({ children, dark }: { children: React.ReactNode; dark: boolean }) {
  return (
    <div className="flex max-w-[95%] gap-2">
      <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-[#E8A850]/20 text-[11px] font-black ${dark ? "text-[#F0B860]" : "text-[#8A5300]"}`}>✦</span>
      <div
        aria-live="polite"
        className={`flex min-w-0 flex-1 flex-col gap-2 rounded-2xl rounded-tl-[5px] border px-3.5 py-2.5 text-[13px] leading-[19px] ${
          dark ? "border-[#252530] bg-[#18181F] text-[#D4D4D8]" : "border-black/8 bg-[#F4F4F6] text-[#27272A]"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function OutlineCard({
  dark,
  screens,
  edited,
  onChange,
  onReset,
  onSelectScreen,
}: {
  dark: boolean;
  screens: string[];
  edited: boolean;
  onChange: (i: number, v: string) => void;
  onReset: () => void;
  onSelectScreen: (i: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <section
      aria-labelledby="st-outline-title"
      className={`rounded-2xl border p-2.5 ${dark ? "border-white/[0.08] bg-[#171720]/85" : "border-black/8 bg-[#F6F6F9]"}`}
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 text-left"
        >
          <h3 id="st-outline-title" className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#A1A1AA]">
            Starter outline · {screens.length} screens
          </h3>
          <span className={`text-[10px] font-semibold ${dark ? "text-[#F0B860]" : "text-[#8A5300]"}`}>{expanded ? "Hide" : "Edit"}</span>
        </button>
        {edited && (
          <button type="button" onClick={onReset} className={`text-[11px] font-semibold hover:underline ${dark ? "text-[#F0B860]" : "text-[#8A5300]"}`}>Reset</button>
        )}
      </div>
      {expanded ? (
        <ol className="mt-2 flex flex-col gap-1.5">
          {screens.map((s, i) => (
            <li key={i} className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectScreen(i)}
                title={`Focus ${s || `Screen ${i + 1}`}`}
                className={`flex size-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold transition-colors ${
                  dark ? "bg-[#23232F] text-[#F5CF8E] hover:bg-[#E8A850] hover:text-[#0E0E12]" : "bg-white text-[#8A5300] hover:bg-[#8A5300] hover:text-white"
                }`}
              >
                {String(i + 1).padStart(2, "0")}
              </button>
              <label htmlFor={`st-outline-${i}`} className="sr-only">Screen {i + 1} name</label>
              <input
                id={`st-outline-${i}`}
                value={s}
                maxLength={OUTLINE_MAX}
                onChange={(e) => onChange(i, e.target.value)}
                className={`min-w-0 flex-1 rounded-lg border px-2.5 py-1 text-[12px] font-medium outline-none transition-colors ${
                  dark
                    ? "border-white/10 bg-[#0D0D12] text-[#FAFAFA] focus:border-[#E8A850]"
                    : "border-black/8 bg-white text-[#111114] focus:border-[#8A5300]"
                }`}
              />
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {screens.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onSelectScreen(i)}
              className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-all active:scale-[0.97] ${
                dark
                  ? "border-white/[0.08] bg-[#101016] text-[#D4D4D8] hover:border-[#E8A850]/70 hover:text-white"
                  : "border-black/8 bg-white text-[#27272A] hover:border-[#8A5300]/50"
              }`}
            >
              <span className={`font-mono text-[9.5px] ${dark ? "text-[#F0B860]" : "text-[#8A5300]"}`}>{String(i + 1).padStart(2, "0")}</span>
              <span>{s || APP_SCREENS[i]}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
