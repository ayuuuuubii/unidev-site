"use client";

import { useEffect, useRef } from "react";
import { drawUni, drawUniMini, UNI_ACTIONS, type Pointer, type UniAction } from "./uni-draw";

type Props = {
  /** The action Uni plays. */
  action?: UniAction;
  /** Loops before Uni goes back to Idle. Leave out to loop forever. */
  loops?: number;
  /** Called when the loops are done and Uni is back to Idle. */
  onDone?: () => void;
  className?: string;
};

/** Uni at full size (128x112 pixels, scaled up with CSS, kept crisp). Plays at 6 frames a second. */
export function Uni({ action = "Idle", loops, onDone, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<Pointer>({ dx: 0, dy: 0 });
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.imageSmoothingEnabled = false;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let state: UniAction = action;
    let frame = 0;
    let left = loops ?? Infinity;
    let last = 0;
    let raf = 0;
    const draw = () => drawUni(ctx, state, frame, pointer.current);
    draw();
    if (reduce) {
      // One frame per action, and the action still ends.
      if (loops !== undefined) {
        const t = setTimeout(() => {
          state = "Idle";
          draw();
          doneRef.current?.();
        }, 1800);
        return () => clearTimeout(t);
      }
      return;
    }
    const tick = (now: number) => {
      if (now - last >= 1000 / 6) {
        last = now;
        frame = (frame + 1) % UNI_ACTIONS[state].frames;
        if (frame === 0 && left !== Infinity && --left <= 0) {
          state = "Idle";
          left = Infinity;
          doneRef.current?.();
        }
        draw();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // Eyes follow the pointer while Uni is idle.
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const cx = r.left + r.width / 2,
        cy = r.top + r.height * 0.6;
      pointer.current = {
        dx: Math.max(-2, Math.min(2, Math.round((e.clientX - cx) / 120))),
        dy: Math.max(-1, Math.min(1, Math.round((e.clientY - cy) / 160))),
      };
    };
    addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
    };
  }, [action, loops]);

  return <canvas ref={ref} width={128} height={112} className={className} role="img" aria-label={UNI_ACTIONS[action].alt} style={{ imageRendering: "pixelated" }} />;
}

/** Uni's head, 16x16, for the header, buttons and chat. Decorative. */
export function UniMini({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) drawUniMini(ctx);
  }, []);
  return <canvas ref={ref} width={16} height={16} className={className} aria-hidden="true" style={{ imageRendering: "pixelated" }} />;
}
