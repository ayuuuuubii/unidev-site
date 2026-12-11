"use client";

import { useSyncExternalStore } from "react";
import { ATTACH_EVENT, readAttachment, setAttachment, type Attachment } from "./launch";

/** The customer's own reference image (shared by every prompt box), and a way to clear it. */
export function useAttachment() {
  const a = useSyncExternalStore<Attachment | null>(
    (on) => {
      window.addEventListener(ATTACH_EVENT, on);
      return () => window.removeEventListener(ATTACH_EVENT, on);
    },
    readAttachment,
    () => null,
  );
  return [a, () => setAttachment(null)] as const;
}
