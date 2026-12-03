"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * A product's picture in a card. Mobile designs stand in one sharp phone, sites and dashboards in a browser window.
 * Pointing at it tilts the device toward the cursor and steps through the product's real screens.
 */
export function CardMedia({ kind, shots, title, priority = false }: { kind: "mobile" | "web" | "dashboard"; shots: string[]; title: string; priority?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [i, setI] = useState(0);
  const list = shots.slice(0, 4);

  useEffect(() => {
    if (!on || list.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % list.length), 1100);
    return () => clearInterval(t);
  }, [on, list.length]);

  const move = (e: React.PointerEvent) => {
    const el = box.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--rx", `${((e.clientY - r.top) / r.height - 0.5) * -10}deg`);
    el.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
  };
  const leave = () => {
    setOn(false);
    setI(0);
    box.current?.style.setProperty("--rx", "0deg");
    box.current?.style.setProperty("--ry", "0deg");
  };

  const phone = kind === "mobile";
  const imgs = list.map((s, n) => (
    <Image
      key={s}
      src={s}
      alt={n === 0 ? `${title} preview` : ""}
      fill
      sizes={phone ? "(max-width: 767px) 45vw, 240px" : "(max-width: 767px) 90vw, 560px"}
      priority={priority && n === 0}
      className={n === i ? "is-on" : undefined}
    />
  ));

  return (
    <div ref={box} className={`mk-cm ${phone ? "is-phone" : "is-web"}`} onPointerEnter={() => setOn(true)} onPointerMove={move} onPointerLeave={leave}>
      {phone ? (
        <div className="mk-phone mk-cm-device">
          <div className="mk-phone-screen">
            <span className="mk-phone-island" aria-hidden="true" />
            {imgs}
          </div>
        </div>
      ) : (
        <div className="mk-window mk-cm-device">
          <i aria-hidden="true" />
          <span>{imgs}</span>
        </div>
      )}
    </div>
  );
}
