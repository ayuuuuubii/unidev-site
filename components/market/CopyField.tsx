"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** A read-only value (a URL or a command) with a Copy button. */
export function CopyField({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch { /* the text stays selectable */ }
  };
  return (
    <div className="mk-copy">
      <code aria-label={label}>{value}</code>
      <button type="button" className="mk-btn mk-btn-ink mk-btn-sm" onClick={copy} aria-live="polite">
        {done ? <><Check aria-hidden="true" /> Copied</> : <><Copy aria-hidden="true" /> Copy</>}
      </button>
    </div>
  );
}
