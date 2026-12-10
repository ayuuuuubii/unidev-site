"use client";

import { useState, useSyncExternalStore } from "react";
import { QR } from "./Prototype";

const noop = () => () => {};

/**
 * The owner's share controls: turn the public prototype link on, then scan the QR code or copy the link; turn it off
 * any time (the old link stops working).
 */
export function SharePanel({ projectId, initial }: { projectId: string; initial: string | null }) {
  const [shareId, setShareId] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const origin = useSyncExternalStore(noop, () => location.origin, () => "");
  const url = shareId && origin ? `${origin}/play/${shareId}` : "";

  const toggle = async (on: boolean) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/studio/share", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ projectId, on }) });
      const j = await res.json().catch(() => null);
      if (!res.ok) setError(j?.error ?? "Could not save. Try again.");
      else setShareId(j.shareId);
    } catch {
      setError("Could not reach uniDev. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {}
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] font-semibold text-[#0F2A22]">Open it on your phone</p>
      {url ? (
        <>
          <QR url={url} />
          <p className="text-[12.5px] leading-[18px] text-[#5f7a6d]">Scan with your camera. Anyone with this link can try the prototype; they can&rsquo;t edit it.</p>
          <div className="flex items-center gap-2">
            <input readOnly value={url} aria-label="Share link" onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-lg border border-[#cfe4d9] bg-white px-2.5 py-1.5 text-[12.5px] text-[#0F2A22]" />
            <button type="button" onClick={copy} className="rounded-full bg-[#0F2A22] px-3 py-1.5 text-[12.5px] font-semibold text-white">{copied ? "Copied" : "Copy"}</button>
          </div>
          <button type="button" disabled={busy} onClick={() => void toggle(false)} className="w-fit text-[12.5px] font-semibold text-[#8a3a00] hover:underline disabled:opacity-50">Stop sharing</button>
        </>
      ) : (
        <>
          <p className="text-[12.5px] leading-[18px] text-[#5f7a6d]">Create a private link to try the prototype on your phone or send it to someone. You can turn it off any time.</p>
          <button type="button" disabled={busy} onClick={() => void toggle(true)} className="w-fit rounded-full bg-[#FF7A1A] px-4 py-2 text-[14px] font-bold text-[#2B1400] hover:bg-[#FF8F3D] disabled:opacity-50">
            {busy ? "Creating…" : "Create share link"}
          </button>
        </>
      )}
      {error && <p role="alert" className="text-[12.5px] text-[#8a3a00]">{error}</p>}
    </div>
  );
}
