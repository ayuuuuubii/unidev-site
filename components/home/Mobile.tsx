import { Selection } from "./Selection";

/** "Built for iPhone and Android" (Figma 30:382): intro, platform chips and two phone previews. */
type PhoneData = {
  bg: string;
  cutout: number;
  brand: string;
  brandColor: string;
  title: string;
  summaryBg: string;
  label: string;
  value: string;
  bars: [number, string][];
  items: string[];
  act: string;
  nav: [string, string, string];
};

const IPHONE: PhoneData = {
  bg: "#f9f6ff",
  cutout: 27,
  brand: "Daymark",
  brandColor: "#242424",
  title: "Your habits",
  summaryBg: "#eae3fe",
  label: "THIS WEEK",
  value: "4 of 7 days",
  bars: [[18, "#242424"], [18, "#242424"], [18, "#242424"], [18, "#242424"], [8, "#c8b9f4"], [8, "#c8b9f4"], [8, "#c8b9f4"]],
  items: ["Morning walk", "Read 10 pages", "Drink water"],
  act: "act-a",
  nav: ["nav-home-a", "nav-prog-a", "nav-set-a"],
};
const ANDROID: PhoneData = {
  bg: "#f2fbf6",
  cutout: 7,
  brand: "Mint Ledger",
  brandColor: "#127557",
  title: "Your money",
  summaryBg: "#dcefe6",
  label: "TOTAL BALANCE",
  value: "$4,820.50",
  bars: [[10, "#9bd1ba"], [18, "#9bd1ba"], [13, "#9bd1ba"], [25, "#9bd1ba"], [18, "#9bd1ba"], [27, "#9bd1ba"], [31, "#127557"]],
  items: ["Groceries", "Savings", "Transit"],
  act: "act-b",
  nav: ["nav-home-b", "nav-prog-b", "nav-set-b"],
};

function Phone({ d }: { d: PhoneData }) {
  return (
    <div className="flex w-[165px] flex-col overflow-hidden rounded-[25px] bg-[#211a37] p-1">
      <div className="flex w-full flex-col items-start gap-2 overflow-hidden rounded-[21px] px-2.5 py-[9px]" style={{ background: d.bg }}>
        <div className="flex w-full items-center justify-between">
          <span className="text-[8px] font-bold leading-3 text-[#1a1a1a]">9:41</span>
          <span className="h-1.5 rounded-[5px] bg-[#211a37]" style={{ width: d.cutout }} />
          <img src="/home/status.svg" alt="" width={13} height={13} className="size-[13px]" />
        </div>
        <p className="text-[10px] font-bold leading-[13px]" style={{ color: d.brandColor }}>
          {d.brand}
        </p>
        <p className="text-[20px] font-bold leading-6 tracking-[-0.7px] text-[#1a1a1a]">{d.title}</p>
        <div className="flex w-full flex-col items-start gap-1 rounded-[11px] p-[9px]" style={{ background: d.summaryBg }}>
          <p className="text-[7px] font-bold leading-[10px] tracking-[0.55px]" style={{ color: d.brandColor }}>
            {d.label}
          </p>
          <p className="text-[17px] font-bold leading-[21px] tracking-[-0.48px] text-[#1a1a1a]">{d.value}</p>
          <div className="flex w-full items-end gap-1">
            {d.bars.map(([h, c], i) => (
              <span key={i} className="w-[11px] rounded-[3px]" style={{ height: h, background: c }} />
            ))}
          </div>
        </div>
        <div className="flex w-full flex-col gap-[5px]">
          {d.items.map((t) => (
            <div key={t} className="flex w-full items-center gap-[5px] rounded-md bg-white px-1.5 py-[5px]">
              <img src={`/home/${d.act}.svg`} alt="" width={11} height={11} className="size-[11px]" />
              <span className="text-[8px] font-semibold leading-[11px] text-[#1a1a1a]">{t}</span>
            </div>
          ))}
        </div>
        <div className="flex w-full justify-between px-2 py-0.5">
          {d.nav.map((n) => (
            <img key={n} src={`/home/${n}.svg`} alt="" width={13} height={13} className="size-[13px]" />
          ))}
        </div>
        <div className="flex w-full justify-center">
          <span className="h-[3px] w-[42px] rounded-[10px] bg-[#211a37]" />
        </div>
      </div>
    </div>
  );
}

function Caption({ children }: { children: string }) {
  return <p className="text-[9px] font-bold leading-[13px] tracking-[0.9px] text-[#514779]">{children}</p>;
}

export function Mobile() {
  return (
    <section aria-labelledby="mobile-title" className="relative overflow-hidden px-5 py-[75px] lg:px-[163px]">
      <img src="/home/mobile-bg.webp" alt="" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="relative mx-auto flex max-w-[1114px] flex-col items-center gap-14 lg:flex-row">
        <div className="flex min-w-px flex-1 flex-col items-start gap-4">
          <h2 id="mobile-title" className="text-[clamp(34px,3.2vw,46px)] font-bold leading-[1.28] tracking-[-0.058em] text-white">
            Built for
            <br />
            iPhone and Android.
          </h2>
          <p className="max-w-[440px] text-[17px] leading-[27px] text-white/80">
            Preview your app on both platforms and refine the experience for smaller screens.
          </p>
          <div className="flex gap-2">
            {[
              ["ic-iphone", "iPhone"],
              ["ic-android", "Android"],
            ].map(([icon, name]) => (
              <span key={name} className="flex items-center gap-[7px] rounded-[10px] border border-[#e6e2db] bg-white px-3 py-2">
                <img src={`/home/${icon}.svg`} alt="" width={17} height={17} className="size-[17px]" />
                <span className="text-[13px] font-semibold leading-[18px] text-[#1a1a1a]">{name}</span>
              </span>
            ))}
          </div>
        </div>
        <div
          className="flex w-full max-w-[632px] shrink-0 items-center justify-center gap-5 rounded-3xl px-[26px] py-[25px] sm:h-[377px]"
          style={{ backgroundImage: "linear-gradient(134.26deg, rgb(250,235,255) 3.68%, rgb(233,223,255) 46.32%, rgb(188,203,252) 77.21%)" }}
        >
          <div className="flex flex-col items-center gap-[9px]">
            <Selection label="iPhone frame" extra="Component" size="165 × 292" delay={3} sizeSide="bottom">
              <Phone d={IPHONE} />
            </Selection>
            <Caption>IPHONE PREVIEW</Caption>
          </div>
          <div className="flex flex-col items-center gap-[9px]">
            <Phone d={ANDROID} />
            <Caption>ANDROID PREVIEW</Caption>
          </div>
        </div>
      </div>
    </section>
  );
}
