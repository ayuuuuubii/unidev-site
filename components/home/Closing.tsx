"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { launchStudio } from "../studio-app/launch";
import { RefChip } from "../studio-app/RefChip";
import { AttachChip, AttachMenu } from "../studio-app/AttachMenu";
import { useAttachment } from "../studio-app/useAttachment";
import { useReference } from "../studio-app/useReference";
import type { Section } from "./doc";
import { ek, Img, T } from "./edit";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Final call to action and footer. The call to action is a deep green panel: the question, one line on what happens
 * next, the prompt box (it keeps the text and goes to sign-up, like the hero's), and on the right three of our real
 * app screens in phone frames. As the panel scrolls into view the phones rise and fan out, tied to the scroll.
 * People who ask for less motion get the phones already in place.
 */
const PHONES = [
  { slug: "vela-fashion-shop-app", name: "Vela", end: { x: -150, y: 60, r: -9 } },
  { slug: "fennec-banking-app", name: "Fennec", end: { x: 0, y: 0, r: 0 } },
  { slug: "m-snack-food-delivery-app", name: "M Snack", end: { x: 150, y: 60, r: 9 } },
];

export function Closing({ s }: { s: Section }) {
  const [value, setValue] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [ref, clearRef] = useReference();
  const [att, clearAtt] = useAttachment();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return input.current?.focus();
    launchStudio(value.trim(), ref, form.current);
  };

  useGSAP(
    () => {
      const phones = gsap.utils.toArray<HTMLElement>(".cl-phone");
      const place = (i: number) => PHONES[i]!.end;
      gsap.matchMedia().add(
        { motion: "(prefers-reduced-motion: no-preference)", still: "(prefers-reduced-motion: reduce)" },
        (ctx) => {
          if (ctx.conditions?.still) {
            phones.forEach((el, i) => gsap.set(el, { x: place(i).x, y: place(i).y, rotate: place(i).r }));
            return;
          }
          gsap.from(".cl-copy > *", {
            y: 30, autoAlpha: 0, duration: 0.7, stagger: 0.1, ease: "power3.out",
            scrollTrigger: { trigger: ".cl-panel", start: "top 75%", once: true },
          });
          gsap.fromTo(
            phones,
            { x: 0, y: 260, rotate: 0 },
            {
              x: (i) => place(i).x,
              y: (i) => place(i).y,
              rotate: (i) => place(i).r,
              ease: "none",
              scrollTrigger: { trigger: ".cl-panel", start: "top 90%", end: "center 55%", scrub: 0.8 },
            },
          );
        },
      );
    },
    { scope: root },
  );

  return (
    <div ref={root} {...ek(s)} className="relative">
      <Img s={s} f="bg" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <section aria-labelledby={`${s.id}-title`} className="relative px-5 py-[90px] lg:px-[120px]">
        <div className="cl-panel relative mx-auto grid max-w-[1114px] overflow-hidden rounded-[36px] bg-[#0F2A22] lg:grid-cols-[1.05fr_1fr]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundImage: "radial-gradient(60% 70% at 100% 100%, rgba(93,200,160,.35), transparent 70%), radial-gradient(45% 50% at 85% 10%, rgba(255,122,26,.22), transparent 70%)" }} />
          <div className="cl-copy relative flex flex-col items-start gap-5 px-7 pb-4 pt-12 sm:px-12 lg:py-16">
            <T s={s} f="title" as="h2" id={`${s.id}-title`} className="text-[clamp(32px,3.4vw,48px)] font-bold leading-[1.08] tracking-[-0.045em] text-white" />
            <T s={s} f="sub" as="p" className="max-w-[440px] text-[17px] leading-[26px] text-white/80" />
            <form ref={form} onSubmit={submit} className="mt-2 flex w-full max-w-[480px] items-center gap-3 rounded-full bg-white py-2 pl-2 pr-2 shadow-[0_20px_40px_-20px_rgba(0,0,0,.5)]">
              <AttachMenu up />
              <label htmlFor={`${s.id}-prompt`} className="sr-only">
                Describe the app you want
              </label>
              <input
                id={`${s.id}-prompt`}
                ref={input}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={s.props.placeholder}
                className="min-w-0 flex-1 bg-transparent text-[15px] leading-[21px] text-[#0F2A22] outline-none placeholder:text-[#5f7a6d]"
              />
              <button type="submit" aria-label="Start my app" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#FF7A1A] transition-[background-color,transform] hover:scale-105 hover:bg-[#FF8F3D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7A1A]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2B1400" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
              </button>
            </form>
            {ref && <RefChip app={ref} onClear={clearRef} dark />}
            {att && <AttachChip a={att} onClear={clearAtt} dark />}
            <T s={s} f="note" as="p" className="text-[13px] text-white/65" />
          </div>
          <div aria-hidden="true" className="relative h-[340px] sm:h-[400px] lg:h-auto lg:min-h-[440px]">
            {PHONES.map((p, i) => (
              <div
                key={p.slug}
                className="cl-phone absolute left-1/2 top-10 -ml-[95px] w-[190px] rounded-[34px] bg-[#0a1c16] p-[7px] shadow-[0_40px_60px_-30px_rgba(0,0,0,.7)] will-change-transform lg:top-14"
                style={{ zIndex: i === 1 ? 2 : 1 }}
              >
                <div className="relative aspect-[1170/2532] overflow-hidden rounded-[28px]">
                  <Image src={`/previews/${p.slug}/cover.webp`} alt="" fill sizes="190px" className="object-cover" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="relative px-5 pb-12 pt-4 lg:px-[120px]">
        <div className="mx-auto flex max-w-[1114px] flex-col gap-[39px] text-[#0F2A22]">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-5">
            <div className="col-span-2 flex flex-col items-start gap-3 md:col-span-1">
              <Link href="/" className="flex items-center gap-2">
                <img src="/home/logo.png" alt="" width={26} height={26} className="size-[26px] object-contain" />
                <T s={s} f="brand" className="text-[21px] font-bold leading-[25px] tracking-[-0.75px]" />
              </Link>
              <T s={s} f="tagline" as="p" className="max-w-[220px] text-[13px] leading-[20px] text-[#2C4A3F]" />
            </div>
            {[
              ["Product", [["Pricing", "#pricing"], ["How it works", "#how"], ["Mobile apps", "#mobile"]]],
              ["Studio", [["Start your app", "#prompt"], ["My projects", "/account/projects"], ["Use with AI agents", "/claude"]]],
              ["Resources", [["FAQ", "#faq"], ["License", "/license"], ["Support", "/account/support"]]],
              ["Legal", [["Terms", "/terms"], ["Privacy", "/privacy"], ["Refunds", "/refunds"]]],
            ].map(([title, links]) => (
              <nav key={title as string} aria-label={title as string} className="flex flex-col items-start gap-3">
                <p className="text-[15px] font-semibold leading-[21px]">{title as string}</p>
                {(links as string[][]).map(([label, href]) => (
                  <Link key={label} href={href} className="text-[14px] leading-[20px] text-[#2C4A3F] transition-colors hover:text-[#0e7c61]">
                    {label}
                  </Link>
                ))}
              </nav>
            ))}
          </div>
          <div className="flex justify-between border-t border-[#cfe4d9] pt-5 text-[12px] leading-[18px]">
            <T s={s} f="copyright" as="p" />
            <T s={s} f="lang" as="p" />
          </div>
        </div>
      </footer>
    </div>
  );
}
