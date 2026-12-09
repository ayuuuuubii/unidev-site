"use client";

import { useState } from "react";
import { Selection } from "./Selection";

/** "Frequently asked questions" (Figma 30:571): intro and an accordion, the open question carries a selection. */
const QA = [
  ["What is uniDev Studio?", "uniDev Studio builds apps with AI. Describe what you want in plain language, then preview and refine the first version."],
  ["Do I need to know how to code?", "No. You describe the app and refine it by chat. The design spec and React Native code come with it when you want to go further."],
  ["Can I build for iPhone and Android?", "Yes. Every app is previewed on both platforms, so you can adjust the experience for each screen size."],
  ["Can I make changes after the first draft?", "Yes. Ask for changes in plain language and the studio updates the screens. Saved projects can be reopened and edited later."],
  ["How do I share an app I’ve built?", "Share the preview link, export the screens to Figma, or download a project that runs on localhost."],
] as const;

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" aria-labelledby="faq-title" className="relative overflow-hidden px-5 py-[75px] lg:px-[163px]">
      <img src="/home/faq-bg.webp" alt="" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="relative mx-auto flex max-w-[1114px] flex-col items-start gap-10 lg:flex-row lg:gap-[55px]">
        <div className="flex w-full flex-col gap-[11px] lg:w-[400px] lg:shrink-0">
          <h2 id="faq-title" className="text-[clamp(38px,3.8vw,54px)] font-bold leading-[1.09] tracking-[-0.049em] text-white">
            Frequently asked questions
          </h2>
          <p className="text-[17px] leading-[26px] text-white/80">What to know before you build your first app.</p>
        </div>
        <div className="flex w-full min-w-px flex-1 flex-col gap-[9px]">
          {QA.map(([q, a], i) => {
            const isOpen = open === i;
            const item = (
              <div className={`flex w-full flex-col rounded-xl border border-[#e6e2db] px-4 py-[13px] ${isOpen ? "gap-2.5 bg-[#f7eeff]" : "bg-white"}`}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-${i}`}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="text-[15px] font-semibold leading-[21px] text-[#1a1a1a]">{q}</span>
                    <span className={`flex size-[27px] shrink-0 items-center justify-center rounded-[7px] ${isOpen ? "bg-[#e8e3dc]" : "bg-[#f0ede8]"}`}>
                      <img src={`/home/${isOpen ? "minus" : "plus"}.svg`} alt="" width={16} height={16} />
                    </span>
                  </button>
                </h3>
                <p id={`faq-${i}`} hidden={!isOpen} className="text-[14px] leading-[22px] text-[#565656]">
                  {a}
                </p>
              </div>
            );
            return i === 0 ? (
              <Selection key={q} label="Open question" size="659 × 109" sizeSide="right" delay={3.8}>
                {item}
              </Selection>
            ) : (
              <div key={q}>{item}</div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
