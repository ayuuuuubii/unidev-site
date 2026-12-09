import Link from "next/link";
import { PRICING } from "@/components/studio/site-config";
import { Selection } from "./Selection";

/** "A plan for every stage" (Figma 30:486, cards 70:2). Copy from Figma; links from site-config PRICING. */
const PLANS = [
  {
    name: "Free",
    price: "$0",
    billed: "No card needed",
    blurb: "Try the studio on a real app idea.",
    cta: "Start free",
    href: PRICING.free.href,
    glow: "glow-free",
    features: ["2 generations to try the studio", "6 app images to try", "Phone preview on iOS and Android", "Landing page for your app", "Design spec and React Native code"],
  },
  {
    name: "Pro",
    price: "$20",
    billed: "$240 billed once a year",
    blurb: "For people who design apps every week.",
    cta: "Get Pro",
    href: PRICING.plans[0]?.href ?? "/login",
    glow: "glow-pro",
    popular: true,
    features: [
      "120 generations a month",
      "300 app images a month",
      "Saved projects you can reopen and edit by chat",
      "Download a project that runs on localhost (Next.js + Expo)",
      "Export to Figma",
      "Everything in Free",
    ],
  },
  {
    name: "Max",
    price: "$32",
    billed: "$384 billed once a year",
    blurb: "For studios and teams shipping many apps.",
    cta: "Get Max",
    href: PRICING.plans[1]?.href ?? "/login",
    glow: "glow-max",
    features: ["Unlimited generations", "1,000 app images a month", "Everything in Pro"],
  },
];

function Card({ p }: { p: (typeof PLANS)[number] }) {
  return (
    <article
      className={`relative flex h-full min-h-[528px] w-full flex-col items-start gap-[18px] rounded-md border px-[22px] pb-[22px] pt-[26px] ${p.popular ? "border-black/12 bg-[#f2f2f5]" : "border-black/7 bg-[#f5f5f7]"}`}
    >
      <img src={`/home/${p.glow}.svg`} alt="" className="pointer-events-none absolute left-[-1px] top-[-1px] size-[calc(100%+2px)] max-w-none" />
      <div className="relative flex items-center gap-3">
        <img src="/home/dot.svg" alt="" width={32} height={32} className="-m-1 size-8" />
        <h3 className="text-[21px] font-medium tracking-[-0.21px] text-[#111114]">{p.name}</h3>
      </div>
      <p className="relative flex items-baseline gap-1.5 text-[#111114]">
        <span className="text-[46px] font-medium tracking-[-1.38px]">{p.price}</span>
        <span className="text-[22px]">/mo</span>
      </p>
      <p className="relative text-[13px] text-[#55555f]">{p.billed}</p>
      <p className="relative text-[14.5px] leading-[22px] text-[#55555f]">{p.blurb}</p>
      <Link
        href={p.href}
        className={`relative flex w-full items-center justify-center gap-2.5 rounded py-[11px] text-[14.5px] font-medium transition-transform hover:-translate-y-px active:translate-y-0 ${p.popular ? "bg-[#111114] text-white" : "border border-[rgba(17,17,20,0.85)] bg-white/60 text-[#111114]"}`}
      >
        {p.cta}
        <span className="text-[15px] font-normal" aria-hidden="true">
          →
        </span>
      </Link>
      <ul className="relative flex w-full flex-col gap-[13px] rounded bg-white/82 px-4 py-[18px] shadow-[0px_2px_10px_0px_rgba(26,26,51,0.06)] backdrop-blur-[10px]">
        {p.features.map((f) => (
          <li key={f} className="flex w-full items-start gap-2.5">
            <img src="/home/check.svg" alt="" width={16} height={16} className="size-4 shrink-0" />
            <span className="min-w-px flex-1 text-[13.5px] text-[#2a2a30]">{f}</span>
          </li>
        ))}
      </ul>
      {p.popular && (
        <span className="absolute left-1/2 top-[-14.5px] -translate-x-1/2 rounded-full bg-[#111114] px-3 py-1.5 text-[12.5px] font-medium text-white">Most popular</span>
      )}
    </article>
  );
}

export function Pricing() {
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="relative scroll-mt-4 overflow-hidden px-5 py-[75px] lg:px-[163px]">
      <img src="/home/pricing-bg.webp" alt="" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="relative mx-auto flex max-w-[1114px] flex-col items-center gap-[29px]">
        <div className="flex flex-col items-center gap-[9px] text-center">
          <h2 id="pricing-title" className="text-[clamp(36px,3.8vw,54px)] font-bold leading-[1.13] tracking-[-0.048em] text-white">
            A plan for every stage
          </h2>
          <p className="text-[17px] leading-[26px] text-white/80">Start with an idea, then choose a plan as your product grows.</p>
        </div>
        <div className="grid w-full grid-cols-1 gap-[22px] pt-4 md:grid-cols-3">
          {PLANS.map((p) =>
            p.popular ? (
              <Selection key={p.name} label="Card · Pro" extra="Auto layout ↓ 18" size="357 × 528" sizeSide="bottom-left" delay={3.4}>
                <Card p={p} />
              </Selection>
            ) : (
              <Card key={p.name} p={p} />
            ),
          )}
        </div>
        <p className="text-center text-[12px] leading-[18px] text-white/80">
          Images are included in your plan and reset each month. For app and code generations you pay your AI provider directly.
        </p>
      </div>
    </section>
  );
}
