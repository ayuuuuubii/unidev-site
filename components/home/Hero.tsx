"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Selection } from "./Selection";

/** Hero (Figma 30:32): gradient image, headline, prompt box with the "Prompt box" selection. */
export function Hero() {
  const [value, setValue] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return input.current?.focus();
    try {
      sessionStorage.setItem("studio-prompt", value);
    } catch {}
    router.push("/register");
  };

  return (
    <section id="prompt" aria-labelledby="hero-title" className="relative flex flex-col items-center overflow-hidden px-2">
      <img src="/home/hero-bg.png" alt="" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="relative flex h-[min(678px,88svh)] min-h-[520px] w-full max-w-[1474px] flex-col items-center justify-center gap-9 overflow-hidden rounded-b-[15px] rounded-t-[2px] px-5 pb-[13px]">
        <img src="/home/hero-gradient.png" alt="" className="pointer-events-none absolute inset-0 size-full rounded-b-[15px] object-cover" />
        <div className="relative flex flex-col items-center gap-[9px] text-center">
          <h1
            id="hero-title"
            className="h-rise text-[clamp(32px,4.4vw,49px)] font-bold leading-[1.16] tracking-[-0.054em] text-[#1a1a1a]"
            style={{ animationDelay: "0.1s" }}
          >
            Build something with uniDev Studio
          </h1>
          <p className="h-rise text-[15px] leading-[23px] text-[#565656]" style={{ animationDelay: "0.3s" }}>
            Bring a new product, an internal tool or a whole business to life.
          </p>
        </div>
        <div className="h-rise relative w-full max-w-[598px]" style={{ animationDelay: "0.5s" }}>
          <Selection label="Prompt box" size="598 × 57" delay={1.3}>
            <form onSubmit={submit} className="flex w-full items-center gap-3 rounded-[27px] border border-[#e7e7e7] bg-white px-4 py-3">
              <button
                type="button"
                aria-label="Attach a reference"
                className="flex size-[31px] shrink-0 items-center justify-center rounded-full border border-[#e2e2e2] bg-[#fafafa] hover:bg-white"
              >
                <img src="/home/add.svg" alt="" width={15} height={15} />
              </button>
              <label htmlFor="hero-prompt" className="sr-only">
                Describe what to build
              </label>
              <input
                id="hero-prompt"
                ref={input}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Ask uniDev Studio to build a blog…"
                className="min-w-0 flex-1 bg-transparent text-[15px] leading-[21px] text-[#1a1a1a] outline-none placeholder:text-[#626262]"
              />
              <div className="flex shrink-0 items-center gap-[22px]">
                <span className="hidden items-center gap-1.5 text-[13px] leading-[18px] text-[#626262] sm:flex">
                  Build
                  <img src="/home/chevron.svg" alt="" width={12} height={12} />
                </span>
                <button type="submit" aria-label="Send" className="flex size-[17px] items-center justify-center">
                  <img src="/home/mic.svg" alt="" width={17} height={17} />
                </button>
              </div>
            </form>
          </Selection>
        </div>
      </div>
    </section>
  );
}
