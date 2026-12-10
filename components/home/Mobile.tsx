"use client";

import { useEffect, useRef, useState } from "react";
import type { Section } from "./doc";
import { ek, Img, T } from "./edit";

/**
 * "Built for iPhone and Android": one of our real app demos (public/apps/<id>, embed mode) running in a phone frame.
 * The iPhone / Android switch tells the running app to change platform (phone.js listens for { unidevOS }), so the
 * visitor watches the same screen take each platform's status bar, navigation and type, without a reload. The frame
 * changes with it. The demo loads only once the section comes near the screen.
 */
type OS = "ios" | "android";

const APPS = [
  { id: "bank", name: "Fennec" },
  { id: "food", name: "M Snack" },
  { id: "flight", name: "Wayfare" },
  { id: "kora", name: "Kora" },
  { id: "stride", name: "Stride" },
  { id: "vela", name: "Vela" },
];

const SCREEN_W = 300; // the demo runs at 390 x 844 and is scaled to this width
const SCALE = SCREEN_W / 390;

export function Mobile({ s }: { s: Section }) {
  const [os, setOs] = useState<OS>("ios");
  const [app, setApp] = useState("bank");
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  // The platform the current demo was loaded with; later switches are sent to the running demo by message.
  const [srcOs, setSrcOs] = useState<OS>(os);
  const osRef = useRef<OS>(os);
  useEffect(() => { osRef.current = os; }, [os]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Tell the running app to switch platform.
  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ unidevOS: os }, location.origin);
  }, [os]);

  const pick = (id: string) => { if (id !== app) { setReady(false); setSrcOs(os); setApp(id); } };
  const android = os === "android";
  const name = APPS.find((a) => a.id === app)?.name ?? "";

  return (
    <section {...ek(s)} id={s.id === "mobile" ? "mobile" : undefined} aria-labelledby={`${s.id}-title`} className="relative overflow-hidden px-5 py-[75px] lg:px-[120px]">
      <Img s={s} f="bg" className="pointer-events-none absolute inset-0 size-full object-cover" />
      <div className="relative mx-auto flex max-w-[1114px] flex-col items-center gap-12 lg:flex-row lg:gap-16">
        <div className="flex min-w-px flex-1 flex-col items-start gap-5">
          <T s={s} f="title" as="h2" id={`${s.id}-title`} className="text-[clamp(34px,3.2vw,46px)] font-bold leading-[1.15] tracking-[-0.05em] text-[#0F2A22]" />
          <T s={s} f="body" as="p" className="max-w-[440px] text-[17px] leading-[27px] text-[#2C4A3F]" />

          {/* Platform switch */}
          <div role="group" aria-label="Platform" className="mt-2 flex rounded-full border border-[#d5e6dd] bg-white p-1 shadow-[0_10px_30px_-18px_rgba(6,40,30,.5)]">
            {(["ios", "android"] as const).map((o) => (
              <button
                key={o}
                type="button"
                aria-pressed={os === o}
                onClick={() => setOs(o)}
                className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-semibold transition-colors ${os === o ? "bg-[#0F2A22] text-white" : "text-[#0F2A22] hover:bg-[#eef6f2]"}`}
              >
                <img src={`/home/${o === "ios" ? "ic-iphone" : "ic-android"}.svg`} alt="" width={17} height={17} className={`size-[17px] ${os === o ? "invert" : ""}`} />
                <T s={s} f={o === "ios" ? "chip1" : "chip2"} />
              </button>
            ))}
          </div>

          {/* App picker */}
          <div className="flex flex-col gap-2">
            <T s={s} f="pick" as="p" className="text-[14px] text-[#2C4A3F]" />
            <div className="flex flex-wrap gap-1.5">
              {APPS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={app === a.id}
                  onClick={() => pick(a.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${app === a.id ? "border-[#0e7c61] bg-[#e3f4ec] text-[#0e7c61]" : "border-[#e1ebe6] bg-white/70 text-[#2C4A3F] hover:border-[#b9d8c9]"}`}
                >
                  {a.name}
                </button>
              ))}
            </div>
          </div>
          <T s={s} f="note" as="p" className="max-w-[440px] text-[14px] leading-[22px] text-[#2C4A3F]" />
        </div>

        {/* The phone */}
        <div
          ref={box}
          className="flex w-full max-w-[560px] shrink-0 flex-col items-center gap-4 rounded-[28px] px-2 py-7 sm:px-6 sm:py-9"
          style={{ backgroundImage: "linear-gradient(134.26deg, #f4fbf7 3.68%, #dcf2e7 46.32%, #ffe3cf 77.21%)" }}
        >
          <div
            className={`mb-phone relative p-[9px] shadow-[0_50px_80px_-40px_rgba(6,40,30,.55)] ${android ? "rounded-[40px] bg-[#202124]" : "rounded-[52px] bg-[#111]"}`}
          >
            <div
              className={`mb-phone relative overflow-hidden bg-white ${android ? "rounded-[31px]" : "rounded-[43px]"}`}
              style={{ width: SCREEN_W, height: Math.round(844 * SCALE) }}
            >
              {near && (
                <iframe
                  key={app}
                  ref={frame}
                  src={`/apps/${app}/index.html?embed=1&os=${srcOs}`}
                  title={`${name} app, live demo`}
                  onLoad={() => { frame.current?.contentWindow?.postMessage({ unidevOS: osRef.current }, location.origin); setReady(true); }}
                  className="absolute left-0 top-0 h-[844px] w-[390px] origin-top-left border-0 transition-opacity duration-500"
                  style={{ transform: `scale(${SCALE})`, opacity: ready ? 1 : 0 }}
                />
              )}
              {/* Camera: Dynamic Island on iPhone, punch-hole on Android */}
              <span
                aria-hidden="true"
                className={`mb-phone pointer-events-none absolute left-1/2 top-[9px] z-10 h-[26px] -translate-x-1/2 rounded-full bg-black ${android ? "w-[11px] !h-[11px] top-[12px]" : "w-[92px]"}`}
              />
            </div>
          </div>
          <p className="flex items-center gap-2 text-[13px] font-semibold text-[#0F2A22]" aria-live="polite">
            <span className="inline-block size-2 animate-pulse rounded-full bg-[#22b07d]" aria-hidden="true" />
            {name} on {android ? "Android" : "iPhone"}, live
          </p>
        </div>
      </div>
      <style>{`.mb-phone{transition:border-radius .5s cubic-bezier(.2,.8,.2,1),background-color .5s,width .5s cubic-bezier(.2,.8,.2,1),height .5s,top .5s}@media (prefers-reduced-motion:reduce){.mb-phone{transition:none}}`}</style>
    </section>
  );
}
