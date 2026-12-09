"use client";

import { useRef, useState } from "react";
import { launchStudio } from "../studio-app/launch";
import { RefChip } from "../studio-app/RefChip";
import { useReference } from "../studio-app/useReference";
import { Selection } from "./Selection";
import type { Section } from "./doc";
import { ek, Img, T } from "./edit";

/** Hero (Figma 30:32): full-bleed animated gradient under the floating nav, headline, prompt box with the "Prompt box" selection. */
// A soft CSS wash that fades into the page background. The hero used to run its own shader on top of the page
// shader: the two mixed into an olive cast at the top and left a dark band where the hero ended.
const HERO_BASE =
  "radial-gradient(60% 55% at 85% 0%, rgba(255,226,204,.55), transparent 70%), radial-gradient(70% 60% at 10% 10%, rgba(93,200,160,.45), transparent 70%), linear-gradient(180deg, #b8e7d4 0%, #d3f0e3 55%, rgba(233,246,240,0) 100%)";
export function Hero({ s }: { s: Section }) {
  const [value, setValue] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [ref, clearRef] = useReference();

  // Sending opens the studio from this box (StudioPortal plays the transition).
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return input.current?.focus();
    launchStudio(value.trim(), ref, form.current);
  };

  return (
    <section {...ek(s)} id={s.id === "hero" ? "prompt" : undefined} aria-labelledby={`${s.id}-title`} className="relative flex flex-col items-center overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundImage: HERO_BASE }} />
      <Img s={s} f="bg" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="relative flex h-[min(649px,90svh)] min-h-[540px] w-full flex-col items-center justify-center gap-9 px-5 pb-10 pt-[72px]">
        <Img s={s} f="gradient" className="pointer-events-none absolute inset-0 size-full object-cover" />
        <div className="relative flex flex-col items-center gap-[9px] text-center">
          <T
            s={s}
            f="title"
            as="h1"
            id={`${s.id}-title`}
            className="h-rise text-[clamp(32px,4.4vw,49px)] font-bold leading-[1.16] tracking-[-0.054em] text-[#0F2A22]"
            style={{ animationDelay: "0.1s" }}
          />
          <T s={s} f="sub" as="p" className="h-rise text-[15px] leading-[23px] text-[#565656]" style={{ animationDelay: "0.3s" }} />
        </div>
        <div className="h-rise relative w-full max-w-[598px]" style={{ animationDelay: "0.5s" }}>
          <Selection label="Prompt box" size="598 × 57" delay={1.3}>
            <form ref={form} onSubmit={submit} className="flex w-full flex-wrap items-center gap-3 rounded-[27px] border border-[#e7e7e7] bg-white px-4 py-3">
              <button
                type="button"
                aria-label="Attach a reference"
                className="flex size-[31px] shrink-0 items-center justify-center rounded-full border border-[#e2e2e2] bg-[#fafafa] hover:bg-white"
              >
                <img src="/home/add.svg" alt="" width={15} height={15} />
              </button>
              {ref && <RefChip app={ref} onClear={clearRef} />}
              <label htmlFor={`${s.id}-prompt`} className="sr-only">
                Describe what to build
              </label>
              <input
                id={`${s.id}-prompt`}
                ref={input}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={s.props.placeholder}
                className="min-w-0 flex-1 bg-transparent text-[15px] leading-[21px] text-[#1a1a1a] outline-none placeholder:text-[#626262]"
              />
              <div className="flex shrink-0 items-center gap-[22px]">
                <span className="hidden items-center gap-1.5 text-[13px] leading-[18px] text-[#626262] sm:flex">
                  <T s={s} f="mode" />
                  <img src="/home/chevron.svg" alt="" width={12} height={12} />
                </span>
                <button type="submit" aria-label="Send" className="flex size-[34px] items-center justify-center rounded-full bg-[#FF7A1A] transition-colors hover:bg-[#FF8F3D]">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2B1400" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
                </button>
              </div>
            </form>
          </Selection>
        </div>
      </div>
    </section>
  );
}
