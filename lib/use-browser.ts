"use client";

import { useSyncExternalStore } from "react";

/*
 * Browser facts read without an effect, so the first client render matches the server and later renders update
 * by subscription (the React way, instead of setState inside useEffect).
 */

const noop = () => () => {};

/** False on the server and during hydration, true once the page runs in the browser. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

const REDUCE = "(prefers-reduced-motion: reduce)";

/** Whether the visitor asked for reduced motion (false on the server). */
export function useReducedMotion() {
  return useSyncExternalStore(
    (on) => {
      const mq = window.matchMedia(REDUCE);
      mq.addEventListener("change", on);
      return () => mq.removeEventListener("change", on);
    },
    () => window.matchMedia(REDUCE).matches,
    () => false,
  );
}
