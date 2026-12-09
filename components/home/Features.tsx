import { Selection } from "./Selection";

/** "For building and beyond" (Figma 30:237): two feature cards, the payments card carries a selection. */
export function Features() {
  return (
    <section aria-labelledby="features-title" className="relative overflow-hidden px-5 py-[55px] lg:px-[163px]">
      <img src="/home/build-bg.webp" alt="" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="relative mx-auto flex max-w-[1114px] flex-col gap-[31px]">
        <h2 id="features-title" className="pl-6 text-[36px] font-bold leading-[44px] tracking-[-1.4px] text-white">
          For building and beyond
        </h2>
        <div className="flex flex-col gap-4 md:flex-row">
          <article className="relative flex h-[437px] min-w-px flex-1 flex-col overflow-hidden rounded-3xl">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-3xl">
              <div className="absolute inset-0" style={{ backgroundImage: "linear-gradient(126.09deg, rgb(0,0,234) 3.68%, rgb(0,52,173) 77.21%)" }} />
              <img src="/home/tools-card.webp" alt="" className="absolute size-full object-cover" />
            </div>
            <div className="relative h-[315px] w-full shrink-0 overflow-hidden">
              <img src="/home/integrations.png" alt="" className="pointer-events-none absolute left-[-30.77%] top-[-60.05%] h-[203.61%] w-[265.03%] max-w-none" />
            </div>
            <div
              className="relative flex min-h-px flex-1 flex-col gap-2.5 px-[25px] py-[22px] text-white"
              style={{ backgroundImage: "linear-gradient(159.05deg, rgb(0,0,234) 3.68%, rgb(0,52,173) 77.21%)" }}
            >
              <h3 className="text-[18px] font-semibold leading-6 tracking-[-0.35px]">Your tools, connected</h3>
              <p className="text-[14px] leading-[21px]">A workspace linked to the tools you already use.</p>
            </div>
          </article>
          <Selection label="Card · Payments" size="550 × 437" delay={2.2} className="flex min-w-px flex-1">
            <article className="relative flex h-[437px] w-full flex-col overflow-hidden rounded-3xl border border-[#e8e5e0] bg-[#f5f4ef]">
              <div className="relative h-[315px] w-full shrink-0 overflow-hidden">
                <img src="/home/integrations.png" alt="" className="pointer-events-none absolute left-[-135.1%] top-[-55.53%] h-[203.61%] w-[265.03%] max-w-none" />
              </div>
              <div className="relative flex min-h-px flex-1 flex-col gap-2.5 px-[25px] py-[22px]">
                <h3 className="text-[18px] font-semibold leading-6 tracking-[-0.35px] text-[#1a1a1a]">Payments, processed</h3>
                <p className="text-[14px] leading-[21px] text-[#585858]">A checkout ready for your customers, in many countries.</p>
              </div>
            </article>
          </Selection>
        </div>
      </div>
    </section>
  );
}
