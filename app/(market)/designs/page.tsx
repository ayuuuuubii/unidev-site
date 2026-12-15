import type { Metadata } from "next";
import Image from "next/image";
import { DESIGNS } from "@/components/studio-app/designs";
import { UseAsReference } from "@/components/studio-app/UseAsReference";
import { DemoQR } from "@/components/studio-app/DemoQR";
import { Shape } from "@/components/u/Shape";
import "./designs.css";

export const metadata: Metadata = {
  title: "Our app designs",
  description: "Six complete mobile app designs for iPhone and Android. Open the live demo, or use one as the reference for your own app.",
};

/** /designs: every uniDev app design, with its live demo and a button to use it as the AI's reference. */
export default function DesignsPage() {
  return (
    <div className="dz relative overflow-hidden bg-white px-5 pb-24 pt-14 sm:pt-20">
      <Shape shape="bag" className="pointer-events-none absolute right-[4%] top-10 hidden w-[120px] rotate-[8deg] lg:block" />
      <Shape shape="star" className="pointer-events-none absolute left-[5%] top-40 hidden w-[80px] -rotate-12 lg:block" />
      <header className="mx-auto flex max-w-[720px] flex-col items-center gap-3 text-center">
        <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#8a5300]">Our designs</p>
        <h1 className="u-display text-[clamp(36px,6vw,72px)] text-[#0e0e12]">Six apps, ready to be yours</h1>
        <p className="max-w-[560px] text-[16px] leading-[25px] text-[#5c5c66]">
          Open a live demo and try it like a real app. When one feels right, use it as the reference: the AI follows its style and builds your own app, in your brand.
        </p>
      </header>

      <ul className="mx-auto mt-14 grid max-w-[1160px] gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {DESIGNS.map((d, i) => (
          <li key={d.app} className="flex flex-col overflow-hidden rounded-[28px] border-2 border-[#0e0e12] bg-white shadow-[0_6px_0_#0e0e12]">
            <div className="relative flex h-[380px] items-end justify-center gap-3 overflow-hidden bg-[#fff4df] px-6 pt-8">
              {(["1", "cover", "2"] as const).map((shot, k) => (
                <Image
                  key={shot}
                  src={`/previews/${d.slug}/${shot}.webp`}
                  alt={k === 1 ? `${d.name}, home screen` : ""}
                  width={1170}
                  height={2532}
                  sizes="(min-width: 1024px) 140px, (min-width: 640px) 22vw, 40vw"
                  priority={i < 3 && k === 1}
                  className={`w-[31%] rounded-[18px] border-[3px] border-[#0e0e12] bg-white object-cover shadow-[0_18px_40px_-18px_rgba(14,14,18,.45)] ${
                    k === 1 ? "z-10 mb-0" : "-mb-10 opacity-90"
                  }`}
                />
              ))}
            </div>
            <div className="flex flex-1 flex-col gap-4 p-6">
              <div>
                <h2 className="u-display text-[26px] text-[#0e0e12]">{d.name}</h2>
                <p className="text-[14px] font-semibold text-[#8a5300]">{d.kind}</p>
              </div>
              <ul className="flex flex-col gap-1.5 text-[14px] leading-[20px] text-[#5c5c66]">
                {d.flows.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span aria-hidden="true" className="font-bold text-[#8a5300]">✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap gap-2 pt-2">
                <a
                  href={`/apps/${d.app}/index.html`}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-[#0e0e12] px-5 py-2.5 text-[14px] font-bold text-[#0e0e12] shadow-[0_3px_0_#0e0e12] transition-colors hover:bg-[#fff4df]"
                >
                  Open demo
                  <span className="sr-only">: {d.name} (opens in a new tab)</span>
                  <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M8 7h9v9" /></svg>
                </a>
                <UseAsReference id={d.app} name={d.name} />
                <DemoQR path={`/apps/${d.app}/index.html`} name={d.name} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
