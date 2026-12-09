"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Selection } from "./Selection";

/** Final call to action (Figma 30:609) and footer (30:625), on one shared gradient image. */
export function Closing() {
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
    <div className="relative overflow-hidden bg-[#191919]">
      <img src="/home/closing-bg.webp" alt="" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <section aria-labelledby="cta-title" className="relative flex h-[472px] flex-col items-center justify-center gap-[37px] px-5">
        <h2 id="cta-title" className="text-center text-[clamp(28px,2.6vw,36px)] font-bold leading-[1.25] tracking-[-1.35px] text-[#0d1330]">
          Ready to bring your idea to life?
        </h2>
        <Selection label="Prompt box" size="472 × 88" delay={4.2} className="w-full max-w-[472px]">
          <form onSubmit={submit} className="flex w-full flex-col gap-2.5 rounded-[27px] border border-[#e7e7e7] bg-white px-4 py-3">
            <label htmlFor="cta-prompt" className="sr-only">
              Describe what to build
            </label>
            <input
              id="cta-prompt"
              ref={input}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Ask uniDev Studio to build a blog…"
              className="w-full bg-transparent text-[15px] leading-[21px] text-[#1a1a1a] outline-none placeholder:text-[#626262]"
            />
            <div className="flex w-full items-center justify-between">
              <button type="button" aria-label="Attach a reference" className="flex size-[31px] items-center justify-center rounded-full border border-[#e2e2e2] bg-[#fafafa] hover:bg-white">
                <img src="/home/add.svg" alt="" width={15} height={15} />
              </button>
              <div className="flex items-center gap-[22px]">
                <span className="flex items-center gap-1.5 text-[13px] leading-[18px] text-[#626262]">
                  Build
                  <img src="/home/chevron.svg" alt="" width={12} height={12} />
                </span>
                <button type="submit" aria-label="Send" className="flex size-[17px] items-center justify-center">
                  <img src="/home/mic.svg" alt="" width={17} height={17} />
                </button>
              </div>
            </div>
          </form>
        </Selection>
      </section>

      <footer className="relative px-5 py-[73px] lg:px-[163px]">
        <div className="mx-auto flex max-w-[1114px] flex-col gap-[39px] text-[#0d1330]">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-5">
            <Link href="/" className="col-span-2 flex items-center gap-2 self-start md:col-span-1">
              <span
                className="flex size-[23px] items-center justify-center rounded-[7px]"
                style={{ backgroundImage: "linear-gradient(120.17deg, rgb(72,58,255) 3.68%, rgb(0,0,234) 44.85%, rgb(0,52,173) 77.21%)" }}
              >
                <img src="/home/sparkle.svg" alt="" width={16} height={16} />
              </span>
              <span className="text-[21px] font-bold leading-[25px] tracking-[-0.75px]">uniDev Studio</span>
            </Link>
            {[
              ["Product", [["Pricing", "#pricing"], ["How it works", "#how-title"], ["Mobile apps", "#mobile-title"]]],
              ["Solutions", [["For work", "/templates"], ["Small businesses", "/templates"], ["Personal projects", "/freebies"]]],
              ["Resources", [["Learn", "/claude"], ["Templates", "/templates"], ["FAQ", "#faq"]]],
              ["Community", [["Contact", "/account/support"], ["Privacy", "/privacy"], ["Terms", "/terms"]]],
            ].map(([title, links]) => (
              <nav key={title as string} aria-label={title as string} className="flex flex-col items-start gap-3">
                <p className="text-[15px] font-semibold leading-[21px]">{title as string}</p>
                {(links as string[][]).map(([label, href]) => (
                  <Link key={label} href={href} className="text-[13px] leading-[19px] hover:underline">
                    {label}
                  </Link>
                ))}
              </nav>
            ))}
          </div>
          <div className="flex justify-between border-t border-[rgba(13,19,48,0.24)] pt-5 text-[12px] leading-[18px]">
            <p>© uniDev Studio</p>
            <p>English</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
