import { Selection } from "./Selection";

/** "How it works" (Figma 30:251): three steps over a rising curve, note and Get started. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="relative overflow-hidden px-5 py-[55px] lg:px-[163px]">
      <img src="/home/how-bg.webp" alt="" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="relative mx-auto flex max-w-[1114px] flex-col gap-7">
        <h2 id="how-title" className="pl-6 text-[36px] font-bold leading-[44px] tracking-[-1.4px] text-white">
          How it works
        </h2>
        <div className="relative flex h-[461px] w-full flex-col overflow-hidden rounded-[15px] border border-[#e8e5e0] bg-[#f8f7f5]">
          <img src="/home/curve.svg" alt="" className="pointer-events-none absolute left-[-1px] top-[-1px] h-[461px] w-[1114px] max-w-none" />
          <ol className="relative flex flex-col items-start gap-[19px] pl-6 pt-[43px] sm:pl-[49px]">
            <li>
              <Selection label="Step · Describe" size="267 × 71" delay={2.6} sizeSide="right">
                <Step color="#0034ad" title="Describe" text="Start with an idea, in plain language." />
              </Selection>
            </li>
            <li>
              <Step color="#4836b8" title="Refine" text="Shape the first draft with your feedback." />
            </li>
            <li>
              <Step color="#0000ea" title="Publish" text="Share your app when it’s ready." />
            </li>
          </ol>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 px-6">
          <p className="text-[16px] font-medium leading-[23px] text-white/80">From the first prompt to an app you can share.</p>
          <a href="#prompt" className="rounded-full bg-[#0000ea] px-[18px] py-2.5 text-[14px] font-semibold leading-[19px] text-white transition-colors hover:bg-[#1a1aff]">
            Get started
          </a>
        </div>
      </div>
    </section>
  );
}

function Step({ color, title, text }: { color: string; title: string; text: string }) {
  return (
    <div className="flex flex-col items-start gap-[3px] whitespace-nowrap">
      <h3 className="text-[43px] font-bold leading-[47px] tracking-[-1.5px]" style={{ color }}>
        {title}
      </h3>
      <p className="text-[15px] font-medium leading-[21px] text-[#1a1a1a]">{text}</p>
    </div>
  );
}
