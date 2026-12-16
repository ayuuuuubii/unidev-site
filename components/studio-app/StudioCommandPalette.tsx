"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  Search,
  Smartphone,
  Grid3X3,
  Maximize2,
  Hand,
  MousePointer2,
  PanelLeft,
  PanelRight,
  Sparkles,
  Undo2,
  ZoomIn,
  ZoomOut,
  Sun,
  Moon,
} from "lucide-react";

gsap.registerPlugin(useGSAP);

export type StudioTheme = "dark" | "light";

export type CommandItem = {
  id: string;
  label: string;
  category: "Screens" | "Canvas" | "Workspace" | "Actions";
  shortcut?: string;
  icon: "screen" | "fit" | "zoom-in" | "zoom-out" | "grid" | "select" | "hand" | "os" | "left" | "right" | "generate" | "undo" | "theme";
  run: () => void;
};

function CmdIcon({ kind, dark }: { kind: CommandItem["icon"]; dark: boolean }) {
  const cls = `size-4 shrink-0 ${dark ? "text-[#F0B860]" : "text-[#8A5300]"}`;
  switch (kind) {
    case "screen": return <Smartphone className={cls} />;
    case "fit": return <Maximize2 className={cls} />;
    case "zoom-in": return <ZoomIn className={cls} />;
    case "zoom-out": return <ZoomOut className={cls} />;
    case "grid": return <Grid3X3 className={cls} />;
    case "select": return <MousePointer2 className={cls} />;
    case "hand": return <Hand className={cls} />;
    case "os": return <Smartphone className={cls} />;
    case "left": return <PanelLeft className={cls} />;
    case "right": return <PanelRight className={cls} />;
    case "generate": return <Sparkles className="size-4 shrink-0 text-[#F5C77A]" />;
    case "undo": return <Undo2 className={cls} />;
    case "theme": return dark ? <Sun className={cls} /> : <Moon className={cls} />;
  }
}

export function StudioCommandPalette({
  open,
  onClose,
  items,
  theme,
}: {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
  theme: StudioTheme;
}) {
  if (!open) return null;
  return <StudioCommandPaletteInner onClose={onClose} items={items} theme={theme} />;
}

function StudioCommandPaletteInner({
  onClose,
  items,
  theme,
}: {
  onClose: () => void;
  items: CommandItem[];
  theme: StudioTheme;
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dark = theme === "dark";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.label.toLowerCase().includes(q) || item.category.toLowerCase().includes(q));
  }, [items, query]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);

  useGSAP(
    () => {
      if (!rootRef.current) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(".cmd-backdrop", { opacity: 0 }, { opacity: 1, duration: 0.18, ease: "power2.out" });
        gsap.fromTo(".cmd-card", { opacity: 0, y: -14, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.24, ease: "power3.out" });
      });
    },
    { scope: rootRef },
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[activeIndex];
      if (target) {
        target.run();
        onClose();
      }
    }
  };

  return (
    <div ref={rootRef} className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Command palette">
      <div className={`cmd-backdrop fixed inset-0 backdrop-blur-sm ${dark ? "bg-black/60" : "bg-black/25"}`} onClick={onClose} />
      <div
        onKeyDown={onKeyDown}
        className={`cmd-card relative z-10 flex w-full max-w-[540px] flex-col overflow-hidden rounded-2xl border shadow-[0_32px_80px_-20px_rgba(0,0,0,0.75)] ${
          dark ? "border-[#27272F] bg-[#121216]/95 text-[#FAFAFA]" : "border-black/10 bg-white/95 text-[#111114]"
        }`}
      >
        <div className={`flex items-center gap-2.5 border-b px-4 py-3.5 ${dark ? "border-[#22222A]" : "border-black/8"}`}>
          <Search className={`size-4 shrink-0 ${dark ? "text-[#71717A]" : "text-[#6E6E77]"}`} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActiveIndex(0); }}
            placeholder="Jump to screen, switch theme, toggle grid…"
            className={`min-w-0 flex-1 bg-transparent text-[14px] outline-none ${
              dark ? "text-[#FAFAFA] placeholder:text-[#71717A]" : "text-[#111114] placeholder:text-[#8A8A94]"
            }`}
          />
          <kbd className={`rounded-md border px-1.5 py-0.5 text-[10.5px] font-bold ${dark ? "border-[#2A2A34] bg-[#1A1A20] text-[#A1A1AA]" : "border-black/10 bg-[#F4F4F6] text-[#555]"}`}>
            ESC
          </kbd>
        </div>
        <div className="max-h-[340px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className={`px-3 py-8 text-center text-[13px] ${dark ? "text-[#71717A]" : "text-[#6E6E77]"}`}>No matching commands.</p>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                    active
                      ? dark
                        ? "bg-[#3A2A10]/70 text-[#FAFAFA]"
                        : "bg-[#FFF4DF] text-[#111114]"
                      : dark
                        ? "text-[#D4D4D8] hover:bg-[#1A1A20]"
                        : "text-[#3F3F46] hover:bg-[#F4F4F6]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <CmdIcon kind={item.icon} dark={dark} />
                    <span className="truncate text-[13.5px] font-medium">{item.label}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className={`text-[11px] font-medium ${dark ? "text-[#71717A]" : "text-[#8A8A94]"}`}>{item.category}</span>
                    {item.shortcut && (
                      <kbd className={`rounded-md border px-1.5 py-0.5 text-[10.5px] font-bold ${dark ? "border-[#2D2D38] bg-[#18181E] text-[#E4E4E7]" : "border-black/10 bg-white text-[#111114]"}`}>
                        {item.shortcut}
                      </kbd>
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
