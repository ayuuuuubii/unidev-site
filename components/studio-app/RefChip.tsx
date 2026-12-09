"use client";

import Image from "next/image";
import type { RefApp } from "./launch";

/** The picked reference app, shown inside a prompt box, with a button to remove it. */
export function RefChip({ app, onClear, dark = false }: { app: RefApp; onClear: () => void; dark?: boolean }) {
  return (
    <span
      className={`inline-flex max-w-full shrink-0 items-center gap-2 rounded-full py-1 pl-1 pr-1.5 text-[13px] font-semibold ${
        dark ? "bg-white/10 text-white" : "bg-[#e3f4ec] text-[#0F2A22]"
      }`}
    >
      <span className="relative h-7 w-[13px] overflow-hidden rounded-[4px] bg-[#111]">
        <Image src={`/previews/${app.slug}/cover.webp`} alt="" fill sizes="14px" className="object-cover" />
      </span>
      <span className="truncate">Like {app.name}</span>
      <button
        type="button"
        onClick={onClear}
        aria-label={`Remove ${app.name} as reference`}
        className={`flex size-5 items-center justify-center rounded-full ${dark ? "hover:bg-white/15" : "hover:bg-[#cfe9dc]"}`}
      >
        <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M3 3l6 6M9 3l-6 6" />
        </svg>
      </button>
    </span>
  );
}
