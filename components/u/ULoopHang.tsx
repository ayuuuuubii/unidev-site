"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

type Mode = "hang" | "sleep" | "wake";
const POSES: Record<Mode, { src: string; w: number; h: number; line: string }> = {
  hang: { src: "/studio/loop/loop-hang.webp", w: 55, h: 63, line: "Hi! Saved you a branch." },
  sleep: { src: "/studio/loop/loop-hang-sleep.webp", w: 83, h: 83, line: "Just resting my pixels." },
  wake: { src: "/studio/loop/loop-wake.webp", w: 58, h: 53, line: "Huh! I'm up, I'm up." },
};
const NAP_AFTER = 7000;

/**
 * LOOP, the lazy sloth, hanging from a branch at the top of the hero and swinging slowly. Leave the page alone for a
 * few seconds and he falls asleep; move, scroll or type and he wakes up with a start, then goes back to hanging.
 */
export function ULoopHang() {
  const root = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("hang");
  const modeRef = useRef<Mode>("hang");

  useEffect(() => {
    let nap = 0;
    let back = 0;
    const set = (m: Mode) => { modeRef.current = m; setMode(m); };
    const rest = () => { clearTimeout(nap); nap = window.setTimeout(() => set("sleep"), NAP_AFTER); };
    const poke = () => {
      if (modeRef.current === "sleep") {
        set("wake");
        clearTimeout(back);
        back = window.setTimeout(() => { set("hang"); rest(); }, 1600);
        return;
      }
      if (modeRef.current === "hang") rest();
    };
    const evs = ["pointermove", "scroll", "keydown", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, poke, { passive: true }));
    rest();
    return () => { clearTimeout(nap); clearTimeout(back); evs.forEach((e) => window.removeEventListener(e, poke)); };
  }, []);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(".u-hang-swing", { rotation: -5 }, { rotation: 5, duration: 2.6, repeat: -1, yoyo: true, ease: "sine.inOut" });
      });
    },
    { scope: root },
  );

  useGSAP(
    () => {
      if (mode !== "wake" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(".u-hang-wake", { y: 0, scale: 0.9 }, { y: -18, scale: 1.08, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out" });
    },
    { scope: root, dependencies: [mode] },
  );

  return (
    <div ref={root} className="u-hang" aria-hidden="true">
      <div className="u-hang-swing">
        {(Object.keys(POSES) as Mode[]).map((m) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={m} src={POSES[m].src} alt="" width={POSES[m].w} height={POSES[m].h} className={`u-hang-${m} u-pixel ${mode === m ? "is-on" : ""}`} />
        ))}
      </div>
    </div>
  );
}
