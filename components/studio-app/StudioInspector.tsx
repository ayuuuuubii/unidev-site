"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Sparkles, Smartphone, X, Crosshair, Wand2, SlidersHorizontal } from "lucide-react";
import { OUTLINE_MAX } from "./outline";
import type { StudioTheme } from "./StudioCommandPalette";

gsap.registerPlugin(useGSAP);

export type InspectorProps = {
  open: boolean;
  onClose: () => void;
  theme: StudioTheme;
  os: "ios" | "android";
  onOsChange: (os: "ios" | "android") => void;
  selectedLabel: string | null;
  selectedIndex: number;
  totalScreens: number;
  canRename: boolean;
  onRename: (value: string) => void;
  pickedElement: { tag: string; label: string } | null;
  onClearPick: () => void;
  onQuickRefine: (promptText: string) => void;
  saved: boolean;
  busy: boolean;
};

const QUICK_REFINEMENTS = [
  { label: "Airier luxury spacing", prompt: "Increase whitespace and give this screen an airy luxury layout" },
  { label: "Glassmorphic dark surface", prompt: "Upgrade this screen with a sleek high-contrast dark glassmorphic surface" },
  { label: "Fluid micro-interactions", prompt: "Add subtle tactile hover states and smooth micro-interactions" },
  { label: "Sharper type hierarchy", prompt: "Refine typography scale, weight contrast, and visual hierarchy" },
];

export function StudioInspector({
  open,
  onClose,
  theme,
  os,
  onOsChange,
  selectedLabel,
  selectedIndex,
  totalScreens,
  canRename,
  onRename,
  pickedElement,
  onClearPick,
  onQuickRefine,
  saved,
  busy,
}: InspectorProps) {
  const panelRef = useRef<HTMLElement>(null);
  const dark = theme === "dark";

  useGSAP(
    () => {
      if (!open || !panelRef.current) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(panelRef.current, { x: 24, opacity: 0, scale: 0.98 }, { x: 0, opacity: 1, scale: 1, duration: 0.28, ease: "power3.out" });
      });
    },
    { dependencies: [open] },
  );

  if (!open) return null;

  return (
    <aside
      ref={panelRef}
      aria-label="Inspector"
      className={`pointer-events-auto absolute bottom-3 right-3 top-[68px] z-30 flex w-[276px] max-md:left-3 max-md:w-auto flex-col overflow-hidden rounded-2xl border backdrop-blur-2xl backdrop-saturate-[160%] ${
        dark
          ? "border-white/[0.11] bg-[#121218]/78 text-[#FAFAFA] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.12),inset_1px_0_0_rgba(255,255,255,0.05)]"
          : "border-black/[0.08] bg-white/84 text-[#111114] shadow-[0_20px_54px_-20px_rgba(15,23,42,0.2),0_0_0_1px_rgba(25,24,27,0.06),inset_0_1px_0_rgba(255,255,255,0.95)]"
      }`}
    >
      <div className={`flex items-center justify-between border-b px-4 py-3 ${dark ? "border-[#22222A]" : "border-black/8"}`}>
        <div className="flex items-center gap-2">
          <SlidersHorizontal className={`size-3.5 ${dark ? "text-[#F0B860]" : "text-[#8A5300]"}`} />
          <span className="text-[12.5px] font-bold tracking-[-0.01em]">Inspector</span>
        </div>
        <div className="flex items-center gap-2">
          {selectedIndex >= 0 && (
            <span className={`rounded-md px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${dark ? "bg-[#3A2A10] text-[#F5CF8E]" : "bg-[#FFF4DF] text-[#8A5300]"}`}>
              {String(selectedIndex + 1).padStart(2, "0")} / {String(totalScreens).padStart(2, "0")}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className={`flex size-6 items-center justify-center rounded-lg transition-colors ${
              dark ? "text-[#71717A] hover:bg-[#1E1E26] hover:text-[#FAFAFA]" : "text-[#6E6E77] hover:bg-black/5 hover:text-[#111114]"
            }`}
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-3.5">
        {/* Selected Frame Card */}
        <section className={`rounded-xl border p-3 ${dark ? "border-[#23232C] bg-[#18181E]" : "border-black/8 bg-[#F6F6F9]"}`}>
          <p className={`text-[10px] font-bold uppercase tracking-[0.08em] ${dark ? "text-[#71717A]" : "text-[#71717A]"}`}>
            {selectedLabel ? "Selected Frame" : "Canvas Frame"}
          </p>
          {selectedLabel ? (
            canRename ? (
              <input
                value={selectedLabel}
                maxLength={OUTLINE_MAX}
                onChange={(e) => onRename(e.target.value)}
                aria-label="Selected screen name"
                className={`mt-2 w-full rounded-lg border px-2.5 py-1.5 text-[12.5px] font-semibold outline-none transition-colors ${
                  dark
                    ? "border-[#2D2D38] bg-[#0D0D10] text-[#FAFAFA] focus:border-[#E8A850]"
                    : "border-black/12 bg-white text-[#111114] focus:border-[#8A5300]"
                }`}
              />
            ) : (
              <p className="mt-1.5 truncate text-[13.5px] font-bold">{selectedLabel}</p>
            )
          ) : (
            <p className={`mt-1.5 text-[12px] leading-[17px] ${dark ? "text-[#A1A1AA]" : "text-[#52525B]"}`}>
              Click any phone on the canvas to focus, inspect, or refine it with AI.
            </p>
          )}

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {[
              ["W", "390"],
              ["H", "844"],
            ].map(([axis, val]) => (
              <div
                key={axis}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] ${
                  dark ? "border-[#272732] bg-[#0F0F13]" : "border-black/8 bg-white"
                }`}
              >
                <span className="font-semibold text-[#71717A]">{axis}</span>
                <span className="font-bold tabular-nums">{val}</span>
              </div>
            ))}
          </div>

          <div className={`mt-2.5 grid grid-cols-2 gap-1 rounded-lg border p-1 ${dark ? "border-[#272732] bg-[#0F0F13]" : "border-black/8 bg-white"}`}>
            {(["ios", "android"] as const).map((platform) => (
              <button
                key={platform}
                type="button"
                onClick={() => onOsChange(platform)}
                className={`flex items-center justify-center gap-1 rounded-md py-1 text-[11px] font-semibold transition-all ${
                  os === platform
                    ? dark
                      ? "bg-[#E8A850] text-[#0E0E12] shadow-xs"
                      : "bg-[#111114] text-white shadow-xs"
                    : dark
                      ? "text-[#A1A1AA] hover:text-[#FAFAFA]"
                      : "text-[#52525B] hover:text-[#111114]"
                }`}
              >
                <Smartphone className="size-3" />
                {platform === "ios" ? "iPhone" : "Android"}
              </button>
            ))}
          </div>
        </section>

        {/* Picked Element Target */}
        {pickedElement && (
          <section className={`rounded-xl border p-3 ${dark ? "border-[#E8A850]/50 bg-[#3A2A10]/50" : "border-[#E8A850]/35 bg-[#FFF4DF]"}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.06em] ${dark ? "text-[#F5CF8E]" : "text-[#6E4200]"}`}>
                <Crosshair className="size-3.5" /> Element Target
              </span>
              <button
                type="button"
                onClick={onClearPick}
                className={`text-[11px] font-semibold hover:underline ${dark ? "text-[#F5CF8E]" : "text-[#6E4200]"}`}
              >
                Clear
              </button>
            </div>
            <p className="mt-1.5 truncate text-[12px] font-semibold">
              &lt;{pickedElement.tag}&gt; {pickedElement.label ? `“${pickedElement.label}”` : ""}
            </p>
          </section>
        )}

        {/* Quick AI Style Actions */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center gap-1.5">
            <Wand2 className={`size-3.5 ${dark ? "text-[#F0B860]" : "text-[#8A5300]"}`} />
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#71717A]">
              {saved ? "AI Style Actions" : "Quick Style Direction"}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            {QUICK_REFINEMENTS.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={busy}
                onClick={() => onQuickRefine(item.prompt)}
                className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[12px] font-medium transition-all disabled:opacity-50 ${
                  dark
                    ? "border-[#25252E] bg-[#18181E] text-[#D4D4D8] hover:border-[#E8A850]/70 hover:bg-[#3A2A10]/40 hover:text-white"
                    : "border-black/8 bg-[#F8F8FA] text-[#27272A] hover:border-[#8A5300]/50 hover:bg-[#FFF4DF] hover:text-[#111114]"
                }`}
              >
                <span className="truncate">{item.label}</span>
                <Sparkles className={`size-3 shrink-0 opacity-60 transition-transform group-hover:scale-110 group-hover:opacity-100 ${dark ? "text-[#F0B860]" : "text-[#8A5300]"}`} />
              </button>
            ))}
          </div>
        </section>

        {/* Shortcuts */}
        <section className={`mt-auto rounded-xl border p-3 ${dark ? "border-[#23232C] bg-[#0F0F13]" : "border-black/8 bg-[#F4F4F6]"}`}>
          <p className={`text-[10px] font-bold uppercase tracking-[0.08em] ${dark ? "text-[#F0B860]" : "text-[#8A5300]"}`}>Shortcuts</p>
          <dl className="mt-2 flex flex-col gap-1.5 text-[11px]">
            {[
              ["Select / Hand", "V / H"],
              ["Hold to pan", "Space"],
              ["Command palette", "Ctrl K"],
              ["Fit all screens", "⇧ 1"],
              ["Prev / Next", "← / →"],
            ].map(([desc, key]) => (
              <div key={desc} className="flex items-center justify-between gap-2">
                <dt className={dark ? "text-[#A1A1AA]" : "text-[#52525B]"}>{desc}</dt>
                <dd className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${dark ? "bg-[#1C1C24] text-[#E4E4E7]" : "bg-white text-[#111114]"}`}>
                  {key}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </aside>
  );
}
