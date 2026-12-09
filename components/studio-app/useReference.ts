"use client";

import { useEffect, useState } from "react";
import { readReference, REF_EVENT, setReference, type RefApp } from "./launch";

/** The reference app currently picked on the page (shared by every prompt box), and a way to clear it. */
export function useReference() {
  const [ref, setRef] = useState<RefApp | null>(null);
  useEffect(() => {
    setRef(readReference());
    const on = (e: Event) => setRef((e as CustomEvent<RefApp | null>).detail);
    window.addEventListener(REF_EVENT, on);
    return () => window.removeEventListener(REF_EVENT, on);
  }, []);
  return [ref, () => setReference(null)] as const;
}
