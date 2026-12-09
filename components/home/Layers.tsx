/**
 * "Every screen arrives in layers" (Figma 65:2): the heading and an exploded phone whose seven layers fly onto the
 * screen and back on a 9.2s loop, as on the Figma timeline.
 */
import type { Section } from "./doc";
import { ek, Img, T } from "./edit";

const LOOP = 9.2;
const SKEW = "matrix(0.9743700623512268, 0.22495105862617493, 0, 1, 0, 0)";

// left, top, wrapper w/h, layer w/h, radius, name, size (from the Figma frame, 1440 x 780 stage)
const LAYERS = [
  [860, 90, 250.803, 90.902, 257.4, 33, 0, "Status bar", "390 × 50"],
  [839, 125.72, 232.796, 92.025, 238.92, 38.28, 9.24, "Delivery address", "362 × 58"],
  [810.29, 162.3, 230.224, 92.751, 236.28, 39.6, 9.24, "Search field", "358 × 60"],
  [780.29, 203.86, 230.224, 171.951, 236.28, 118.8, 9.24, "Offer card", "358 × 180"],
  [740, 327.52, 250.803, 164.822, 257.4, 106.92, 9.24, "Categories", "390 × 162"],
  [710, 439.04, 250.803, 189.902, 257.4, 132, 9.24, "Ready in 20 minutes", "390 × 200"],
  [689, 569.8, 232.796, 105.225, 238.92, 51.48, 9.24, "Tab bar", "362 × 78"],
] as const;


const pct = (s: number) => `${((s / LOOP) * 100).toFixed(2)}%`;

function keyframes() {
  return LAYERS.map((_, i) => {
    const a = 0.9 + i * 0.22, b = a + 0.9, c = 6 + i * 0.08, d = c + 0.9;
    const dx = 70 + i * 30, dy = 2 + i * 2;
    return `@keyframes h-layer-${i}{0%,${pct(a)}{transform:translate(0,0)}${pct(b)},${pct(c)}{transform:translate(${dx}px,${dy}px)}${pct(d)},100%{transform:translate(0,0)}}
@keyframes h-tag-${i}{0%,${pct(a)}{transform:translate(0,0);opacity:1}${pct(a + 0.5)}{opacity:0}${pct(b)},${pct(c)}{transform:translate(${dx}px,${dy}px);opacity:0}${pct(c + 0.3)}{opacity:0}${pct(d)},100%{transform:translate(0,0);opacity:1}}`;
  }).join("\n");
}

function PhonePart({ left, top, w, h, iw, ih, className }: { left: number; top: number; w: number; h: number; iw: number; ih: number; className: string }) {
  return (
    <div className="absolute flex items-center justify-center" style={{ left, top, width: w, height: h }}>
      <div className="flex-none" style={{ transform: "rotate(13deg) scaleY(0.97) skewX(13deg)" }}>
        <div className={`relative ${className}`} style={{ width: iw, height: ih }} />
      </div>
    </div>
  );
}

export function Layers({ s }: { s: Section }) {
  return (
    <section {...ek(s)} aria-labelledby={`${s.id}-title`} className="relative overflow-hidden">
      <style>{keyframes()}</style>
      <Img s={s} f="bg" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="relative mx-auto flex max-w-[1440px] flex-col items-center gap-6 px-5 py-14 lg:block lg:h-[780px] lg:p-0">
        {/* Heading: plain text on the page, no card (Figma 65:2 leaves the left side open) */}
        <div className="relative z-10 flex w-full max-w-[500px] flex-col items-start gap-4 lg:absolute lg:left-[163px] lg:top-[290px]">
          <T s={s} f="title" as="h2" id={`${s.id}-title`} className="text-[clamp(34px,3.4vw,46px)] font-bold leading-[1.1] tracking-[-0.045em] text-[#0F2A22]" />
          <T s={s} f="body" as="p" className="max-w-[380px] text-[17px] leading-[27px] text-[#2C4A3F]" />
        </div>

        {/* Exploded phone, drawn on the 1440 x 780 Figma stage */}
        <div className="relative h-[560px] w-full overflow-hidden lg:absolute lg:inset-0 lg:h-auto lg:overflow-visible" aria-hidden="true">
          <div className="absolute left-1/2 top-0 h-[780px] w-[1440px] origin-top -translate-x-[940px] max-sm:scale-[0.7] lg:left-0 lg:translate-x-0">
            <PhonePart left={923.57} top={83.92} w={263.665} h={631.112} iw={270.6} ih={570.24} className="rounded-[38.28px] bg-[#17171d] shadow-[30px_40px_70px_0px_rgba(6,40,30,0.35)]" />
            <PhonePart left={923.57} top={83.92} w={263.665} h={631.112} iw={270.6} ih={570.24} className="rounded-[38.28px] border-2 border-[#3a3a46]" />
            <PhonePart left={930} top={92} w={250.803} h={614.942} iw={257.4} ih={557.04} className="rounded-[30.36px] bg-[#fdf3ea]" />
            <PhonePart left={1019.39} top={120.56} w={72.025} h={38.408} iw={73.92} ih={21.78} className="rounded-[11.22px] bg-[#050507]" />
            {LAYERS.map(([left, top, w, h, iw, ih, r, name, size], i) => (
              <div key={name}>
                <div
                  className="h-layer absolute flex items-center justify-center"
                  style={{ left, top, width: w, height: h, animation: `h-layer-${i} ${LOOP}s ease-in-out infinite` }}
                >
                  <div className="flex-none" style={{ transform: SKEW }}>
                    <div
                      className="relative overflow-hidden border border-white/70 shadow-[14px_18px_30px_-6px_rgba(6,40,30,0.24)]"
                      style={{ width: iw, height: ih, borderRadius: r }}
                    >
                      <img src={`/home/l${i}.png`} alt="" className="absolute inset-0 size-full object-cover" />
                    </div>
                  </div>
                </div>
                <div
                  className="h-tag absolute flex gap-1.5 whitespace-nowrap rounded-[4px] bg-[#0F2A22] px-1.5 py-0.5 text-[11px] text-white"
                  style={{ left, top: top - 22, animation: `h-tag-${i} ${LOOP}s ease-in-out infinite` }}
                >
                  <span className="font-medium">{name}</span>
                  <span className="opacity-70">{size}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
