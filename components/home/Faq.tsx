"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useRef, useState } from "react";
import { safeHref, type Section } from "./doc";
import { ek, Img, T } from "./edit";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * "Frequently asked questions": the title and a "still have a question?" card on the left (it stays in view on wide
 * screens), the questions on the right. One question is open at a time; the answer slides open (CSS grid rows), and
 * the plus turns into a cross. On scroll the questions come in one after the other, the same way as Pricing.
 * People who ask for less motion get everything in place without movement.
 */
export function Faq({ s }: { s: Section }) {
  const [open, setOpen] = useState(0);
  const root = useRef<HTMLElement>(null);
  const QA = [1, 2, 3, 4, 5].filter((n) => s.props[`q${n}`]).map((n) => [`q${n}`, `a${n}`] as const);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".fq-side > *", {
          y: 30, autoAlpha: 0, duration: 0.7, stagger: 0.1, ease: "power3.out",
          scrollTrigger: { trigger: ".fq-side", start: "top 85%", once: true },
        });
        gsap.from(".fq-item", {
          y: 40, autoAlpha: 0, duration: 0.6, stagger: 0.08, ease: "power3.out",
          scrollTrigger: { trigger: ".fq-list", start: "top 85%", once: true },
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} {...ek(s)} id={s.id === "faq" ? "faq" : undefined} aria-labelledby={`${s.id}-title`} className="relative px-5 py-[90px] lg:px-[120px]">
      <Img s={s} f="bg" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="relative mx-auto flex max-w-[1114px] flex-col items-start gap-10 lg:flex-row lg:gap-16">
        <div className="fq-side flex w-full flex-col gap-4 lg:sticky lg:top-28 lg:w-[380px] lg:shrink-0">
          <T s={s} f="title" as="h2" id={`${s.id}-title`} className="text-[clamp(36px,3.8vw,52px)] font-bold leading-[1.08] tracking-[-0.048em] text-[#0F2A22]" />
          <T s={s} f="sub" as="p" className="text-[17px] leading-[26px] text-[#2C4A3F]" />
          <div className="mt-4 flex flex-col items-start gap-3 rounded-[24px] bg-[#0F2A22] p-6 text-white">
            <T s={s} f="ask" as="p" className="text-[17px] font-semibold leading-[24px]" />
            <T s={s} f="askSub" as="p" className="text-[14px] leading-[21px] text-white/75" />
            <Link
              href={safeHref(s.props.askHref)}
              className="mt-1 rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-[#0F2A22] transition-colors hover:bg-[#dff3ea] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <T s={s} f="askBtn" />
            </Link>
          </div>
        </div>

        <div className="fq-list flex w-full min-w-px flex-1 flex-col gap-3">
          {QA.map(([q, a], i) => {
            const isOpen = open === i;
            return (
              <div
                key={q}
                className={`fq-item rounded-[22px] border transition-[background-color,border-color,box-shadow] duration-300 ${
                  isOpen ? "border-[#bfe3d2] bg-white shadow-[0_24px_50px_-34px_rgba(6,40,30,.45)]" : "border-[#dcebe3] bg-white/70 hover:bg-white"
                }`}
              >
                <h3>
                  <button
                    type="button"
                    id={`${s.id}-q${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`${s.id}-a${i}`}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    className="flex w-full items-center justify-between gap-5 rounded-[22px] px-6 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7c61]"
                  >
                    <T s={s} f={q} className="text-[17px] font-semibold leading-[24px] tracking-[-0.01em] text-[#0F2A22]" />
                    <span
                      aria-hidden="true"
                      className={`relative flex size-9 shrink-0 items-center justify-center rounded-full transition-[background-color,transform] duration-300 ${
                        isOpen ? "rotate-45 bg-[#0F2A22] text-white" : "bg-[#dff3ea] text-[#0e7c61]"
                      }`}
                    >
                      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M8 2.5v11M2.5 8h11" />
                      </svg>
                    </span>
                  </button>
                </h3>
                <div
                  id={`${s.id}-a${i}`}
                  role="region"
                  aria-labelledby={`${s.id}-q${i}`}
                  inert={!isOpen}
                  className="fq-panel grid transition-[grid-template-rows,opacity] duration-300 ease-out"
                  style={{ gridTemplateRows: isOpen ? "1fr" : "0fr", opacity: isOpen ? 1 : 0 }}
                >
                  <div className="overflow-hidden">
                    <T s={s} f={a} as="p" className="max-w-[600px] px-6 pb-6 text-[15px] leading-[24px] text-[#2C4A3F]" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <style>{`@media (prefers-reduced-motion:reduce){.fq-panel,.fq-item,.fq-item span{transition:none!important}}`}</style>
    </section>
  );
}
