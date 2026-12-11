"use client";

import { useEffect, useRef, useState } from "react";

/** LOOP, the uniDev Studio mascot: 8 animated states cut from the brand video (public/studio/loop). */
export type LoopState = "hello" | "thinking" | "eureka" | "coding" | "bug" | "sleep" | "cool" | "victory";

const LINES: Record<LoopState, string> = {
  hello: "Hi! I'm LOOP.",
  thinking: "Hmm… planning your app.",
  eureka: "Got an idea!",
  coding: "Coding, one line at a time.",
  bug: "Oops, something went wrong.",
  sleep: "Zzz… type anything to wake me.",
  cool: "Ready when you are.",
  victory: "Done!",
};

/** What the agent is doing, from the Studio's generation state. */
type Signals = {
  signedIn: boolean | null;
  running: boolean;
  busy: boolean;
  screens: number;
  error: boolean;
  done: boolean;
  /** Changes on every new chat line, so a finished edit can be cheered. */
  chatLength: number;
  lastChatError: boolean;
};

const SLEEP_AFTER = 90_000;

/** Picks LOOP's state: momentary states (hello, eureka, victory) play for a few seconds, then LOOP settles. */
export function useLoopState(s: Signals): LoopState {
  const [flash, setFlash] = useState<LoopState | null>("hello");
  const [asleep, setAsleep] = useState(false);
  const prev = useRef(s);

  const play = (st: LoopState, ms: number) => {
    setFlash(st);
    window.setTimeout(() => setFlash((f) => (f === st ? null : f)), ms);
  };

  useEffect(() => {
    const t = window.setTimeout(() => setFlash((f) => (f === "hello" ? null : f)), 3600);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const p = prev.current;
    prev.current = s;
    // Plan ready: the screens appear on the board.
    if (s.running && p.screens === 0 && s.screens > 0) play("eureka", 2800);
    // Generation finished.
    else if (s.done && !p.done) play("victory", 3800);
    // A chat edit finished without an error.
    else if (p.busy && !s.busy && !s.running && s.chatLength > p.chatLength && !s.lastChatError) play("victory", 3200);
  });

  // Falls asleep when nothing happens for a while; any input or activity wakes it.
  useEffect(() => {
    if (s.running || s.busy) {
      // Wake up for the work, so LOOP is not asleep again the moment it ends.
      const w = window.setTimeout(() => setAsleep(false), 0);
      return () => window.clearTimeout(w);
    }
    let t = window.setTimeout(() => setAsleep(true), SLEEP_AFTER);
    const wake = () => {
      setAsleep(false);
      window.clearTimeout(t);
      t = window.setTimeout(() => setAsleep(true), SLEEP_AFTER);
    };
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, [s.running, s.busy]);

  if (s.error || (s.lastChatError && !s.busy)) return "bug";
  if (flash) return flash;
  if (s.running) return s.screens > 0 ? "coding" : "thinking";
  if (s.busy) return "coding";
  if (asleep) return "sleep"; // never while working: the checks above return first
  return "cool";
}

/** LOOP with a one-line status. Still image for people who turn off animations. */
export function Loop({ state, className = "" }: { state: LoopState; className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`} role="status" aria-live="polite">
      <picture className="block size-[64px] shrink-0">
        <source media="(prefers-reduced-motion: reduce)" srcSet={`/studio/loop/loop-${state}-still.webp`} />
        {/* eslint-disable-next-line @next/next/no-img-element -- animated WebP; the optimiser would flatten it */}
        <img key={state} src={`/studio/loop/loop-${state}.webp`} alt="" width={64} height={64} className="size-[64px] object-contain [image-rendering:pixelated]" />
      </picture>
      <p className="text-[13px] font-semibold leading-[18px] text-[#2C4A3F]">
        <span className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#0e7c61]">LOOP</span>
        {LINES[state]}
      </p>
    </div>
  );
}

/** Preloads every state so switching never flashes empty. */
export function LoopPreload() {
  useEffect(() => {
    const id = window.setTimeout(() => {
      for (const st of Object.keys(LINES)) new window.Image().src = `/studio/loop/loop-${st}.webp`;
    }, 1500);
    return () => window.clearTimeout(id);
  }, []);
  return null;
}

/** LOOP in the home prompt box: waves hello, listens ("Hmm…") while the visitor types, waits otherwise. */
export function PromptLoop({ typing }: { typing: boolean }) {
  const [hello, setHello] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setHello(false), 4200);
    return () => window.clearTimeout(t);
  }, []);
  const state: LoopState = typing ? "thinking" : hello ? "hello" : "cool";
  return (
    <picture className="pointer-events-none -my-2 block size-[46px] shrink-0" title="LOOP">
      <source media="(prefers-reduced-motion: reduce)" srcSet={`/studio/loop/loop-${state}-still.webp`} />
      {/* eslint-disable-next-line @next/next/no-img-element -- animated WebP; the optimiser would flatten it */}
      <img src={`/studio/loop/loop-${state}.webp`} alt="" width={46} height={46} className="size-[46px] object-contain" />
    </picture>
  );
}
