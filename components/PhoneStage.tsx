"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { appDesigns, type AppId } from "@/lib/apps";
import { useCheckout } from "@/components/Checkout";
import { APP_PRICE } from "@/lib/catalog";

type OS = "ios" | "android";

/** The live app demos on one stage. One switch changes the platform of every phone at once. */
export function PhoneStage({ prices }: { prices: Partial<Record<AppId, string>> }) {
  const [os, setOs] = useState<OS>("ios");
  const { buy } = useCheckout();
  const frames = useRef<(HTMLIFrameElement | null)[]>([]);

  // Tell every embedded app which platform to draw (the apps listen for { unidevOS }).
  const send = useCallback((value: OS, f?: HTMLIFrameElement | null) => {
    const targets = f ? [f] : frames.current;
    targets.forEach((el) => el?.contentWindow?.postMessage({ unidevOS: value }, window.location.origin));
  }, []);

  useEffect(() => send(os), [os, send]);

  // Answer the switch: the phones dip and spring back one after another while their frames change shape.
  const stage = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !stage.current) return;
    const phones = stage.current.querySelectorAll(".phone");
    const tween = gsap.fromTo(phones, { scale: 0.95, y: 6 }, { scale: 1, y: 0, duration: 0.7, stagger: 0.07, ease: "back.out(2)", clearProps: "transform" });
    return () => {
      tween.kill();
    };
  }, [os]);

  return (
    <div ref={stage} className={`ph-stage ph-${os}`}>
      <div className="os-switch" role="radiogroup" aria-label="Platform">
        {(["ios", "android"] as const).map((v) => (
          <button key={v} type="button" role="radio" aria-checked={os === v} onClick={() => setOs(v)}>
            {v === "ios" ? "iOS" : "Android"}
          </button>
        ))}
        <span className="os-thumb" aria-hidden="true" />
      </div>

      <ul className="phones" role="list">
        {appDesigns.map((a, i) => (
          <li key={a.id} className="app" style={{ "--i": i } as React.CSSProperties}>
            <div className="phone">
              <div className="phone-screen">
                <iframe
                  ref={(el) => {
                    frames.current[i] = el;
                  }}
                  src={`/apps/${a.id}/index.html?embed=1`}
                  loading={i < 3 ? "eager" : "lazy"}
                  title={`${a.name}, ${a.kind.toLowerCase()} demo`}
                  onLoad={(e) => send(os, e.currentTarget)}
                />
              </div>
              <span className="phone-cam" aria-hidden="true" />
            </div>

            <div className="app-info">
              <h3>{a.name}</h3>
              <p className="app-kind">{a.kind}</p>
              <p className="app-sum">{a.summary}</p>
              <ul className="app-flows" role="list">
                {a.flows.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <p className="app-meta">{a.screens}, for iOS and Android</p>
              <div className="app-actions">
                <button type="button" className="b b-light" onClick={() => buy(prices[a.id], `${a.name} app design`)}>
                  Buy for ${APP_PRICE}
                </button>
                <a className="b b-ghost-light" href={`/apps/${a.id}/index.html`} target="_blank" rel="noopener">
                  Open full demo
                </a>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
