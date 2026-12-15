"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { QR } from "./Prototype";

const noop = () => () => {};

/**
 * "On my phone": a QR code of a design's live demo, so a visitor on a computer can try it on their own phone in a few
 * seconds. Shown on larger screens only; on a phone the "Open demo" link already opens it there.
 */
export function DemoQR({ path, name }: { path: string; name: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const origin = useSyncExternalStore(noop, () => location.origin, () => "");

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div ref={box} className="relative hidden md:block">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[14px] font-bold text-[#0e0e12] transition-colors hover:bg-[#fff4df]"
      >
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h3v-3" /></svg>
        On my phone
      </button>
      {open && origin && (
        <div id={id} role="dialog" aria-label={`Open ${name} on your phone`} className="absolute bottom-[calc(100%+8px)] left-0 z-30 flex w-[216px] flex-col gap-2 rounded-2xl border-2 border-[#0e0e12] bg-white p-4 shadow-[0_6px_0_#0e0e12]">
          <p className="text-[13px] font-bold text-[#0e0e12]">Try {name} on your phone</p>
          <QR url={`${origin}${path}`} size={180} />
          <p className="text-[12.5px] leading-[18px] text-[#5c5c66]">Point your camera at the code. It opens the live demo, no app to install.</p>
        </div>
      )}
    </div>
  );
}
