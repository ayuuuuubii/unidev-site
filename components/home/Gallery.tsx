import Link from "next/link";
import { BUTTON_GRADIENT, Gradient } from "./Gradient";
import { Selection } from "./Selection";

/** "One platform, endless possibilities" (Figma 30:50): headline, two shader buttons, staggered floating prompt cards. */
const BLUE = "linear-gradient(118.9deg, rgb(80,68,243) 3.68%, rgb(41,26,240) 27.2%, rgb(0,0,234) 50%, rgb(0,52,173) 77.2%)";
const ACCENT = "linear-gradient(120.17deg, rgb(250,235,255) 3.68%, rgb(162,138,250) 24.27%, rgb(0,0,234) 52.21%, rgb(0,52,173) 77.21%)";

function Bubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="shrink-0 rounded-[17px] rounded-br-[4px] border border-[#e1dedb] bg-white px-[11px] py-2">
      <p className="whitespace-nowrap text-[10px] font-medium leading-[15px] text-[#1a1a1a]">{children}</p>
    </div>
  );
}
function Dots({ color }: { color: string }) {
  return (
    <div className="flex gap-1">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-[5px] rounded-[5px]" style={{ background: color }} />
      ))}
    </div>
  );
}
function Bar({ w, h = 4, color }: { w: number; h?: number; color: string }) {
  return <span className="block shrink-0 rounded-[3px]" style={{ width: w, height: h, background: color }} />;
}
function Phone({ dark, motif }: { dark: boolean; motif: React.ReactNode }) {
  return (
    <div
      className={`flex w-full flex-col items-start gap-[9px] rounded-[22px] border px-2.5 py-[9px] ${dark ? "border-[#191919] bg-[#191919]" : "border-[#e6e3e0] bg-white"}`}
    >
      <div className="flex w-full justify-center">
        <span className={`h-2 w-[37px] rounded-[7px] ${dark ? "bg-black" : "bg-[#222]"}`} />
      </div>
      <div className="flex w-full items-center gap-[7px]">
        <span className="size-4 rounded-[20px]" style={{ backgroundImage: ACCENT }} />
        <Bar w={52} h={5} color={dark ? "#fbf5e9" : "#cbcbcb"} />
      </div>
      <div className="flex h-[147px] w-full flex-col items-center justify-center gap-[9px] rounded-xl" style={{ backgroundImage: BLUE }}>
        {motif}
      </div>
      <Dots color={dark ? "#505050" : "#e4e4e4"} />
      <Bar w={89} h={5} color={dark ? "#606060" : "#d5d5d5"} />
      <Bar w={67} color={dark ? "#474747" : "#efefef"} />
      <div className="flex w-full justify-center pt-[7px]">
        <span className={`h-[3px] w-[45px] rounded-[4px] ${dark ? "bg-[#f3f1eb]" : "bg-[#282828]"}`} />
      </div>
    </div>
  );
}

const STREAK = [
  "eeppbbbebddd".split(""),
  "eeppebbbbbeb".split(""),
  "eeppbbbebbbb".split(""),
  "eeppebbbbbeb".split(""),
  "eeppbbbebbbb".split(""),
];
const STREAK_COLORS: Record<string, string> = { e: "#ececec", p: "#8274fa", b: "#b4a3fb", d: "#0034ad" };
const streakColor = (row: number, col: number, c: string) => (col >= 8 && c === "b" ? (row === 0 ? "#0000ea" : "#0000ea") : STREAK_COLORS[c]);

export function Gallery() {
  return (
    <section aria-labelledby="gallery-title" className="relative flex flex-col items-center gap-[35px] overflow-hidden px-6 pb-[76px] pt-14">
      <img src="/home/made-bg.webp" alt="" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="relative flex flex-col items-center gap-[15px] text-center">
        <p className="text-[11px] font-semibold leading-4 tracking-[0.25px] text-[#ded4ff]">Made with uniDev Studio</p>
        <h2 id="gallery-title" className="text-[clamp(32px,3.6vw,42px)] font-bold leading-[1.14] tracking-[-0.046em] text-[#faebff]">
          One platform
          <br />
          Endless possibilities
        </h2>
        <div className="flex gap-2">
          <Link href="/templates" className="relative overflow-hidden rounded-full border border-white/30 px-[17px] py-2.5 text-[15px] font-medium leading-[19px] text-[#faebff]" style={{ backgroundImage: BLUE }}>
            <Gradient params={BUTTON_GRADIENT} className="rounded-full" />
            <span className="relative">View templates</span>
          </Link>
          <a href="#prompt" className="relative overflow-hidden rounded-full border border-[#0000ea] px-[17px] py-2.5 text-[15px] font-medium leading-[19px] text-white" style={{ backgroundImage: BLUE }}>
            <Gradient params={BUTTON_GRADIENT} className="rounded-full" />
            <span className="relative">Get started</span>
          </a>
        </div>
      </div>

      <div className="relative -mx-6 w-[calc(100%+48px)] overflow-x-auto pb-6 pt-8">
        <div className="mx-auto flex w-max items-end justify-center gap-[18px] px-6">
          <div className="h-float-down flex w-[150px] shrink-0 flex-col items-start gap-2">
            <Bubble>Build a pricing page.</Bubble>
            <div className="flex w-full flex-col items-start gap-3 rounded-[11px] px-[13px] py-4" style={{ backgroundImage: BLUE }}>
              <Dots color="#f6e8ff" />
              <p className="text-[22px] font-bold leading-7 tracking-[-0.5px] text-white">Plans</p>
              <Bar w={84} color="#e0d6ff" />
              <Bar w={108} color="#e0d6ff" />
              <Bar w={62} color="#e0d6ff" />
              <span className="h-[21px] w-[108px] rounded-[17px] bg-[#fff6eb]" />
            </div>
          </div>

          <div className="h-float-up w-[148px] shrink-0" style={{ animationDelay: "0.35s" }}>
            <Selection label="Mobile app" size="148 × 310" delay={1.8} className="w-full">
              <div className="flex flex-col items-start gap-2">
                <Bubble>Build a mobile app.</Bubble>
                <Phone dark motif={<img src="/home/petal.svg" alt="" width={55} height={55} />} />
              </div>
            </Selection>
          </div>

          <div className="h-float-down flex w-[177px] shrink-0 flex-col items-start gap-2" style={{ animationDelay: "0.7s" }}>
            <Bubble>Show this month’s revenue.</Bubble>
            <div className="flex w-full flex-col items-start gap-1.5 rounded-xl border border-[#e6e3e0] bg-white px-[11px] py-2.5">
              <Bar w={42} color="#d7d7d7" />
              <p className="text-[23px] font-bold leading-[26px] tracking-[-1px] text-[#555]">$1M</p>
              <img src="/home/revenue.svg" alt="" width={154} height={46} />
            </div>
            <Bubble>Add a dark-mode switch.</Bubble>
            <div className="flex w-full items-center justify-between rounded-[10px] bg-[#191919] px-2.5 py-3">
              <p className="text-[11px] font-semibold leading-[15px] text-white">Dark mode</p>
              <span className="h-[15px] w-[33px] rounded-[10px]" style={{ backgroundImage: ACCENT }} />
            </div>
          </div>

          <div className="h-float-up flex w-[285px] shrink-0 flex-col items-end gap-2" style={{ animationDelay: "1.05s" }}>
            <Bubble>Make a landing page for our summer launch.</Bubble>
            <div className="flex w-full flex-col items-start gap-3.5 rounded-[11px] px-[13px] py-3" style={{ backgroundImage: BLUE }}>
              <Dots color="#f6e8ff" />
              <div className="flex w-full items-center justify-between">
                <div className="flex flex-col items-start gap-[9px]">
                  <p className="text-[24px] font-bold leading-6 tracking-[-0.8px] text-white">
                    Launch
                    <br />
                    week
                  </p>
                  <Bar w={90} color="#ddcfff" />
                  <span className="h-[18px] w-[63px] rounded-xl bg-[#fff4e9]" />
                </div>
                <img src="/home/petal-lg.svg" alt="" width={111} height={111} />
              </div>
            </div>
          </div>

          <div className="h-float-down flex w-[177px] shrink-0 flex-col items-start gap-2">
            <Bubble>Let shoppers filter by size.</Bubble>
            <div className="flex w-full gap-[5px] rounded-[10px] bg-[#191919] px-2 py-2.5">
              {["S", "M", "L"].map((s, i) => (
                <span key={s} className={`rounded-[10px] px-[13px] py-1 text-[10px] font-bold leading-[13px] text-white ${i === 0 ? "bg-[#0000ea]" : "bg-[#272727]"}`}>
                  {s}
                </span>
              ))}
            </div>
            <Bubble>Build a habit tracker.</Bubble>
            <div className="flex w-full flex-col items-start gap-1.5 rounded-[11px] border border-[#e6e3e0] bg-white p-[11px]">
              <Bar w={51} h={5} color="#d6d6d6" />
              {STREAK.map((row, r) => (
                <div key={r} className="flex gap-[3px]">
                  {row.map((c, col) => (
                    <span key={col} className="size-[9px] rounded-[2px]" style={{ background: streakColor(r, col, c) }} />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="h-float-up flex w-[148px] shrink-0 flex-col items-start gap-2" style={{ animationDelay: "0.35s" }}>
            <Bubble>Design a story for socials.</Bubble>
            <Phone
              dark={false}
              motif={
                <>
                  <img src="/home/story.svg" alt="" width={50} height={50} />
                  <span className="h-3 w-[69px] rounded-xl bg-[#fbf5e9]" />
                </>
              }
            />
          </div>

          <div className="h-float-down flex w-[150px] shrink-0 flex-col items-start gap-2" style={{ animationDelay: "0.7s" }}>
            <Bubble>Make a team handbook.</Bubble>
            <div className="flex w-full flex-col items-start gap-2.5 rounded-[11px] bg-[#191919] px-3 py-3.5">
              <Dots color="#777" />
              <p className="text-[22px] font-bold leading-[27px] tracking-[-0.5px] text-white">Q4 plan</p>
              <Bar w={101} h={5} color="#737373" />
              <Bar w={88} color="#595959" />
              <div className="flex h-[60px] w-full items-center justify-center rounded-md" style={{ backgroundImage: BLUE }}>
                <img src="/home/petal-sm.svg" alt="" width={33} height={33} />
              </div>
              <Bar w={86} color="#717171" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
