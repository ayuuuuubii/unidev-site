"use client";

import { useSyncExternalStore } from "react";
import { readReference, REF_EVENT, setReference, type RefApp } from "./launch";

/** The reference app currently picked on the page (shared by every prompt box), and a way to clear it. */
export function useReference() {
  // readReference returns the same object from REF_APPS each time, so the snapshot is stable between changes.
  const ref = useSyncExternalStore<RefApp | null>(
    (on) => {
      window.addEventListener(REF_EVENT, on);
      return () => window.removeEventListener(REF_EVENT, on);
    },
    readReference,
    () => null,
  );
  return [ref, () => setReference(null)] as const;
}
