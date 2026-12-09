import { safeHref, type Section } from "./doc";
import { ek, T } from "./edit";
import { Runway } from "./Runway";

/**
 * "What you get" (replaces the old three-word "How it works"): the four things a customer receives with their app,
 * each shown for the demo brand ALBA rather than described: the phone preview, the design spec, the React Native
 * code and the Figma export with a landing page. Cards lift on hover; the code scrolls while the pointer is on it.
 */
const SWATCHES = [
  ["#151413", "Ink"],
  ["#4A2E1F", "Brown"],
  ["#F6F1EA", "Cream"],
  ["#F3F3F2", "Tile"],
] as const;
const SPACING = [4, 8, 12, 16, 24];

// Tokens: k keyword, f function/tag, s string, p plain, c comment.
const CODE: [string, string][][] = [
  [["k", "import"], ["p", " { View, Text } "], ["k", "from"], ["s", " 'react-native'"], ["p", ";"]],
  [["k", "import"], ["p", " { Image } "], ["k", "from"], ["s", " 'expo-image'"], ["p", ";"]],
  [["p", ""]],
  [["k", "export function"], ["f", " LookCard"], ["p", "({ look, onAdd }) {"]],
  [["k", "  return"], ["p", " ("]],
  [["f", "    <View"], ["p", " style={s.card}>"]],
  [["f", "      <Image"], ["p", " source={look.image} />"]],
  [["f", "      <Text"], ["p", " style={s.name}>{look.name}"], ["f", "</Text>"]],
  [["f", "      <Text"], ["p", " style={s.price}>{look.price}"], ["f", "</Text>"]],
  [["f", "      <Pressable"], ["p", " onPress={onAdd}>"]],
  [["f", "        <Text>"], ["s", "Add full look"], ["f", "</Text>"]],
  [["f", "      </Pressable>"]],
  [["f", "    </View>"]],
  [["p", "  );"]],
  [["p", "}"]],
  [["p", ""]],
  [["c", "// Colours and type come from your brand"]],
  [["k", "const"], ["p", " s = StyleSheet.create({"]],
  [["p", "  card: { backgroundColor: "], ["s", "'#FFFFFF'"], ["p", " },"]],
  [["p", "  name: { fontFamily: "], ["s", "'SourceSerif4'"], ["p", " },"]],
  [["p", "  cta: { backgroundColor: "], ["s", "'#151413'"], ["p", " },"]],
  [["p", "});"]],
];
const TOKEN: Record<string, string> = { k: "#FF9A4D", f: "#7FE0BF", s: "#F6D7A7", p: "#DCEFE7", c: "#6E9C8B" };

const CSS = `
.wyg-card{transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s ease}
.wyg-card:hover{transform:translateY(-2px);box-shadow:0 0 0 1px rgba(255,255,255,.9),0 34px 60px -34px rgba(6,40,30,.5)}
.wyg-code{transition:transform 6s linear}
.wyg-card:hover .wyg-code{transform:translateY(calc(-100% + 230px))}
.wyg-back{transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.wyg-card:hover .wyg-back{transform:translate(-14px,6px) rotate(-7deg)}
@media (prefers-reduced-motion:reduce){.wyg-card,.wyg-code,.wyg-back{transition:none!important}.wyg-card:hover .wyg-code{transform:none}}
`;

const card = "wyg-card flex flex-col overflow-hidden rounded-2xl border border-white/80 bg-white/90 shadow-[0_24px_50px_-30px_rgba(6,40,30,0.45)] backdrop-blur";

export function HowItWorks({ s }: { s: Section }) {
  return (
    <section {...ek(s)} id={s.id === "how" ? "how" : undefined} aria-labelledby={`${s.id}-title`} className="relative px-5 py-20 lg:py-24">
      <style>{CSS}</style>
      <div className="mx-auto flex max-w-[1114px] flex-col items-center gap-12">
        <div className="flex max-w-[640px] flex-col items-center gap-4 text-center">
          <T s={s} f="title" as="h2" id={`${s.id}-title`} className="text-[clamp(32px,3.6vw,46px)] font-bold leading-[1.1] tracking-[-0.045em] text-[#0F2A22]" />
          <T s={s} f="sub" as="p" className="text-[17px] leading-[27px] text-[#2C4A3F]" />
        </div>

        <ul className="grid w-full gap-5 md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[auto_auto]" role="list">
          {/* 1. The app on both phones */}
          <li className={`${card} lg:row-span-2`}>
            <Head s={s} n={1} />
            <div className="relative mt-6 h-[680px] overflow-hidden lg:h-auto lg:min-h-[680px] lg:flex-1">
              <Phone src="/home/runway/screen-2.webp" className="wyg-back absolute left-[calc(50%-178px)] top-[64px] w-[190px] -rotate-[4deg] opacity-95" label="Android" />
              {/* The iPhone runs the real ALBA app (Runway.tsx): visitors can swipe looks and fill the bag */}
              <div className="absolute left-[calc(50%-147px)] top-2 z-10 rounded-[44px] bg-[#141414] p-[7px] shadow-[0_30px_60px_-28px_rgba(6,40,30,0.6)]">
                <div className="relative h-[600px] w-[280px] overflow-hidden rounded-[37px] bg-white">
                  <Runway brand="Alba" active />
                </div>
              </div>
              <p className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0F2A22] px-3 py-1.5 text-[12px] font-semibold text-white">
                <span className="mr-1.5 inline-block size-1.5 animate-pulse rounded-full bg-[#5DC8A0] align-middle" aria-hidden="true" />
                Live: try the app
              </p>
            </div>
          </li>

          {/* 2. Design spec */}
          <li className={card}>
            <Head s={s} n={2} />
            <div className="flex flex-col gap-5 px-6 pb-7 pt-5">
              <div className="flex gap-3">
                {SWATCHES.map(([c, name]) => (
                  <span key={c} className="flex flex-col items-center gap-1.5">
                    <span className="size-11 rounded-full border border-black/10" style={{ background: c }} title={name} />
                    <span className="font-mono text-[10px] text-[#2C4A3F]">{c}</span>
                  </span>
                ))}
              </div>
              <div className="flex items-end justify-between border-y border-[rgba(15,42,34,0.1)] py-4">
                <span className="flex flex-col gap-1 text-[12px] text-[#5b6f67]">Inter<span className="text-[28px] leading-none text-[#151413]">Aa</span></span>
                <span className="flex flex-col items-end gap-1 text-[12px] text-[#5b6f67]">Source Serif 4<span className="font-serif4 text-[24px] font-medium leading-none tracking-[0.22em] text-[#4A2E1F]">ALBA</span></span>
              </div>
              <div className="flex items-end gap-3">
                {SPACING.map((n) => (
                  <span key={n} className="flex flex-col items-center gap-1.5">
                    <span className="rounded-[3px] bg-[#0E7C61]" style={{ width: n, height: n, opacity: 0.45 + n / 50 }} />
                    <span className="text-[10px] text-[#5b6f67]">{n}</span>
                  </span>
                ))}
              </div>
            </div>
          </li>

          {/* 3. React Native code */}
          <li className={card}>
            <Head s={s} n={3} />
            <div className="mx-5 mb-5 mt-4 overflow-hidden rounded-xl bg-[#0F2A22]">
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="flex gap-1.5" aria-hidden="true"><i className="size-2.5 rounded-full bg-[#FF5F57]" /><i className="size-2.5 rounded-full bg-[#FEBC2E]" /><i className="size-2.5 rounded-full bg-[#28C840]" /></span>
                <span className="text-[10px] text-[#9cc7b7]">LookCard.tsx</span>
              </div>
              <div className="h-[230px] overflow-hidden px-4 pb-4">
                <pre className="wyg-code font-mono text-[11px] leading-[19px]" aria-label="Example React Native component for the ALBA app">
                  {CODE.map((line, i) => (
                    <div key={i}>{line.map(([t, v], j) => <span key={j} style={{ color: TOKEN[t] }}>{v}</span>)}{line.length === 1 && !line[0][1] ? " " : null}</div>
                  ))}
                </pre>
              </div>
            </div>
            <p className="mx-5 mb-5 -mt-1 self-start rounded-full bg-[#e9f6f0] px-3 py-1 text-[12px] font-medium text-[#0E7C61]">Next.js + Expo, runs on localhost</p>
          </li>

          {/* 4. Figma export and landing page */}
          <li className={`${card} md:col-span-2`}>
            <Head s={s} n={4} />
            <div className="grid gap-4 px-6 pb-6 pt-4 sm:grid-cols-2">
              <div className="grid h-[200px] grid-cols-[104px_1fr] overflow-hidden rounded-xl border border-[rgba(15,42,34,0.12)]">
                <div className="flex flex-col gap-1 bg-[#1e1e1e] p-2.5 text-[11px] text-[#cfcfcf]">
                  <span className="mb-1 text-[10px] uppercase tracking-[0.08em] text-[#8a8a8a]">Layers</span>
                  <span className="rounded bg-[#0c8ce9]/25 px-1.5 py-1 text-white">Try the look</span>
                  {["App bar", "Runway", "Pieces", "Full look"].map((l) => <span key={l} className="px-1.5 py-0.5 pl-3">{l}</span>)}
                </div>
                <div className="relative flex items-center justify-center bg-[#e5e5e5]">
                  <span className="absolute left-2 top-1.5 text-[10px] text-[#7a7a7a]">ALBA / Try the look</span>
                  <img src="/home/runway/screen-1.webp" alt="" className="mt-4 h-[160px] w-auto rounded-[6px] shadow-[0_0_0_1.5px_#0c8ce9]" loading="lazy" />
                </div>
              </div>
              <div className="flex h-[200px] flex-col overflow-hidden rounded-xl border border-[rgba(15,42,34,0.12)] bg-white">
                <div className="flex items-center gap-2 border-b border-[rgba(15,42,34,0.08)] px-3 py-2">
                  <span className="flex gap-1" aria-hidden="true"><i className="size-2 rounded-full bg-[#d9d9d9]" /><i className="size-2 rounded-full bg-[#d9d9d9]" /><i className="size-2 rounded-full bg-[#d9d9d9]" /></span>
                  <span className="flex-1 rounded-md bg-[#f3f3f2] px-2 py-0.5 text-center text-[10px] text-[#66625c]">alba.example</span>
                </div>
                <div className="relative flex flex-1 items-center overflow-hidden bg-[#F6F1EA] px-5">
                  <div className="relative z-10 flex flex-col gap-2">
                    <span className="font-serif4 text-[12px] font-medium tracking-[0.22em] text-[#4A2E1F]">ALBA</span>
                    <span className="max-w-[150px] text-[19px] leading-[22px] tracking-[-0.02em] text-[#151413]">Tailored coats for every season.</span>
                    <span className="self-start bg-[#151413] px-3 py-1.5 text-[10px] font-medium text-white">Get the app</span>
                  </div>
                  <img src="/home/runway/m3.webp" alt="" className="absolute bottom-0 right-2 h-[150px] w-auto" loading="lazy" />
                  <img src="/home/runway/m2.webp" alt="" className="absolute bottom-0 right-16 h-[128px] w-auto opacity-90" loading="lazy" />
                </div>
              </div>
            </div>
          </li>
        </ul>

        <T s={s} f="cta" as="a" href={safeHref(s.props.ctaHref)} className="rounded-full bg-[#FF7A1A] px-[22px] py-3 text-[15px] font-semibold leading-[19px] text-[#2B1400] transition-[background-color,transform] duration-200 hover:bg-[#FF8F3D] active:scale-[.97]" />
      </div>
    </section>
  );
}

function Head({ s, n }: { s: Section; n: number }) {
  return (
    <div className="flex flex-col gap-1.5 px-6 pt-6">
      <T s={s} f={`c${n}Title`} as="h3" className="text-[19px] font-semibold leading-[25px] tracking-[-0.01em] text-[#0F2A22]" />
      <T s={s} f={`c${n}Body`} as="p" className="text-[14px] leading-[21px] text-[#5b6f67]" />
    </div>
  );
}

function Phone({ src, className, label }: { src: string; className: string; label: string }) {
  return (
    <div className={`rounded-[38px] bg-[#141414] p-[7px] shadow-[0_30px_60px_-28px_rgba(6,40,30,0.6)] ${className}`}>
      <img src={src} alt={`ALBA app on ${label}`} className="block w-full rounded-[31px]" loading="lazy" />
    </div>
  );
}
