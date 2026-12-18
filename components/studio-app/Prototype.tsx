"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import QRCode from "qrcode";
import { EMPTY_STATE, navScript, uiScript, withOs, withScript, type OS, type ProtoState } from "./frame-html";
import "./studio-app.css";

/**
 * The clickable prototype: one screen at a time, taps move between screens like the real app (tab bar, buttons,
 * back). On a computer the app sits in a phone frame with the screen list, the platform switch and a QR code to open
 * it on a phone; on a phone it fills the screen. Screens run in a sandboxed frame (scripts only, no same-origin) with
 * our navigation script, which only reports which screen to open.
 */
export type ProtoScreen = { id: string; title: string; html: string; tab: string };

const W = 390;
const H = 844;
const noop = () => () => {};

export function Prototype({ appName, screens, aside, backHref }: { appName: string; screens: ProtoScreen[]; aside?: React.ReactNode; backHref?: string }) {
  const android = useSyncExternalStore(noop, () => /android/i.test(navigator.userAgent), () => false);
  const [os, setOs] = useState<OS | null>(null);
  const platform: OS = os ?? (android ? "android" : "ios");
  const [stack, setStack] = useState<string[]>([screens[0]?.id ?? ""]);
  const [dir, setDir] = useState<"fwd" | "back" | "none">("none");
  const [menu, setMenu] = useState(false);
  // Live basket and likes, and the copy the current screen was opened with: a like or a basket change must not
  // reload the screen, so the frame only gets the new state when another screen (or platform) opens.
  const [state, setState] = useState<ProtoState>(EMPTY_STATE);
  const [shown, setShown] = useState<ProtoState>(EMPTY_STATE);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const frame = useRef<HTMLIFrameElement>(null);
  const current = screens.find((s) => s.id === stack.at(-1)) ?? screens[0]!;

  useEffect(() => {
    const on = () => setSize({ w: innerWidth, h: innerHeight });
    on();
    addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  }, []);

  const go = (to: string) => {
    setShown(state);
    if (to === "back") {
      if (stack.length > 1) { setDir("back"); setStack((s) => s.slice(0, -1)); }
      return;
    }
    const target = screens.find((s) => s.id === to);
    if (!target || target.id === current.id) return;
    // Switching tabs starts a new history, like a real tab bar; anything else stacks so back works.
    const firstOfTab = target.tab !== "none" && screens.find((s) => s.tab === target.tab)?.id === target.id;
    setDir(firstOfTab && current.tab !== "none" ? "none" : "fwd");
    setStack((s) => (firstOfTab ? [target.id] : [...s, target.id]));
  };

  useEffect(() => {
    const on = (e: MessageEvent) => {
      const d = e.data as { uni?: string; to?: unknown; state?: Partial<ProtoState> } | null;
      if (e.source !== frame.current?.contentWindow || !d) return;
      // The basket and likes live here, so the next screen shows them (the frame itself keeps nothing).
      if (d.uni === "state" && d.state) {
        const cart = typeof d.state.cart === "number" && d.state.cart >= 0 ? Math.min(99, Math.round(d.state.cart)) : 0;
        const likes = Array.isArray(d.state.likes) ? d.state.likes.filter((x): x is string => typeof x === "string").slice(0, 50).map((x) => x.slice(0, 60)) : [];
        const items = (Array.isArray(d.state.items) ? d.state.items : []).slice(0, 12).flatMap((it) => {
          if (!it || typeof it !== "object") return [];
          const o = it as Record<string, unknown>;
          const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
          const p = typeof o.p === "number" && Number.isFinite(o.p) && o.p >= 0 ? o.p : 0;
          const q = typeof o.q === "number" && o.q >= 1 ? Math.min(99, Math.round(o.q)) : 1;
          return str(o.t, 60) ? [{ t: str(o.t, 60), p, q, x: str(o.x, 120), tpl: str(o.tpl, 24), img: str(o.img, 600) }] : [];
        });
        const seen = Array.isArray(d.state.seen) ? d.state.seen.filter((x): x is string => typeof x === "string" && screens.some((sc) => sc.id === x)) : [];
        setState({ cart, likes, items, seen });
        return;
      }
      if (d.uni === "goto" && typeof d.to === "string") go(d.to);
    };
    addEventListener("message", on);
    return () => removeEventListener("message", on);
  });

  const wide = size.w >= 960;
  // Phone: the screen fills the viewport. Computer: a phone frame as tall as the window allows.
  const scale = size.w === 0 ? 0 : wide ? Math.min(1, (size.h - 64) / (H + 28)) : Math.min(size.w / W, size.h / H);
  const doc = withScript(withScript(withOs(current.html, platform), uiScript(shown, { app: appName, screen: current.id })), navScript({ current: current.id, screens: screens.map(({ id, title, tab }) => ({ id, title, tab })) }));
  const screen = (
    <iframe
      ref={frame}
      key={`${current.id}-${platform}`}
      title={`${appName} · ${current.title}`}
      sandbox="allow-scripts"
      srcDoc={doc}
      className={`pv-scr pv-${dir} block border-0 bg-white`}
      style={{ width: W, height: H }}
    />
  );

  const panel = (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#0e7c61]">Prototype</p>
        <h1 className="mt-1 text-[24px] font-bold leading-[1.15] tracking-[-0.02em] text-[#0F2A22]">{appName}</h1>
        <p className="mt-1.5 text-[14px] leading-[20px] text-[#5f7a6d]">Tap the buttons and the tab bar to move around, like the real app.</p>
      </div>
      <div role="group" aria-label="Platform" className="flex w-fit rounded-full border border-[#dcebe3] bg-[#eef7f2] p-1">
        {(["ios", "android"] as const).map((o) => (
          <button key={o} type="button" aria-pressed={platform === o} onClick={() => { setShown(state); setOs(o); }} className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${platform === o ? "bg-[#0F2A22] text-white" : "text-[#2C4A3F]"}`}>
            {o === "ios" ? "iPhone" : "Android"}
          </button>
        ))}
      </div>
      <nav aria-label="Screens" className="flex flex-col gap-0.5">
        {screens.map((s) => (
          <button key={s.id} type="button" onClick={() => { go(s.id); setMenu(false); }} aria-current={s.id === current.id ? "page" : undefined} className={`rounded-lg px-3 py-2 text-left text-[14px] ${s.id === current.id ? "bg-[#e3f4ec] font-semibold text-[#0F2A22]" : "text-[#2C4A3F] hover:bg-[#eef7f2]"}`}>
            {s.title}
          </button>
        ))}
      </nav>
      {aside}
      <div className="flex flex-col gap-2 border-t border-[#dcebe3] pt-4 text-[13px]">
        {backHref && <Link href={backHref} className="font-semibold text-[#0e7c61] hover:text-[#0F2A22]">← Back to the studio</Link>}
        <Link href="/" className="text-[#5f7a6d] hover:text-[#0F2A22]">Made with <b className="text-[#0F2A22]">uniDev Studio</b>. Design your own app →</Link>
      </div>
    </div>
  );

  return (
    <div className="pv fixed inset-0 flex bg-[#eef7f2] text-[#0F2A22]">
      {scale > 0 && (wide ? (
        <>
          <main className="flex flex-1 items-center justify-center">
            <div style={{ width: (W + 28) * scale, height: (H + 28) * scale }}>
              <div className={`origin-top-left bg-[#111] p-[14px] shadow-[0_40px_80px_-40px_rgba(6,40,30,.6)] ${platform === "android" ? "rounded-[44px]" : "rounded-[58px]"}`} style={{ transform: `scale(${scale})`, width: W + 28 }}>
                <div className={`overflow-hidden ${platform === "android" ? "rounded-[32px]" : "rounded-[46px]"}`}>{screen}</div>
              </div>
            </div>
          </main>
          <aside className="w-[320px] shrink-0 overflow-y-auto border-l border-[#dcebe3] bg-white/90 p-6">{panel}</aside>
        </>
      ) : (
        <main className="relative flex flex-1 items-center justify-center bg-[#0b0b0b]">
          <div style={{ width: W * scale, height: H * scale }}>
            <div className="origin-top-left" style={{ transform: `scale(${scale})`, width: W }}>{screen}</div>
          </div>
          <button type="button" onClick={() => setMenu(true)} aria-label="Screens and options" className="absolute right-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
          {menu && (
            <div className="fixed inset-0 z-20 flex items-end bg-black/40" onClick={() => setMenu(false)}>
              <div role="dialog" aria-label="Screens and options" className="max-h-[80%] w-full overflow-y-auto rounded-t-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>{panel}</div>
            </div>
          )}
        </main>
      ))}
      <style>{`
.pv-fwd{animation:pv-fwd .32s cubic-bezier(.2,.8,.2,1)}
.pv-back{animation:pv-back .32s cubic-bezier(.2,.8,.2,1)}
.pv-none{animation:pv-fade .2s ease-out}
@keyframes pv-fwd{from{transform:translateX(28%);opacity:.4}}
@keyframes pv-back{from{transform:translateX(-28%);opacity:.4}}
@keyframes pv-fade{from{opacity:.4}}
@media (prefers-reduced-motion:reduce){.pv-scr{animation:none}}
`}</style>
    </div>
  );
}

/** A QR code (SVG) for a link, drawn in the browser. */
export function QR({ url, size = 168 }: { url: string; size?: number }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#0F2A22", light: "#ffffff" } }).then((s) => { if (live) setSvg(s); }).catch(() => {});
    return () => { live = false; };
  }, [url]);
  return <div role="img" aria-label="QR code" className="rounded-xl border border-[#dcebe3] bg-white p-2 [&_svg]:block [&_svg]:size-full" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** Public prototype page: a QR code of this page, to open it on a phone. */
export function SelfQR() {
  const url = useSyncExternalStore(noop, () => location.href, () => "");
  if (!url) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] font-semibold text-[#0F2A22]">Open it on your phone</p>
      <QR url={url} />
      <p className="text-[12.5px] text-[#5f7a6d]">Scan with your camera.</p>
    </div>
  );
}
