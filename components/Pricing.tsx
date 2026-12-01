"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AppWindow, ArrowRight, Check, LayoutTemplate, Receipt, ShieldCheck, Workflow } from "lucide-react";
import { useCheckout } from "@/components/Checkout";

export type PricingTier = {
  id: string;
  kind: "template" | "app" | "automation";
  name: string;
  summary: string;
  includes: string[];
  price: number;
  clientPrice: number;
  priceId?: string;
  clientPriceId?: string;
};

type License = "personal" | "client";

const ICONS = { template: LayoutTemplate, app: AppWindow, automation: Workflow } as const;
const FEATURED = "app";

/* ───────── Rolling price: each digit is a 0–9 reel moved with transform only ───────── */
function RollingPrice({ value, prefix }: { value: number; prefix?: string }) {
  const digits = String(value).split("");
  return (
    <span className="roll" aria-label={`${prefix ?? ""}$${value}`}>
      {prefix && (
        <span className="roll-prefix" aria-hidden="true">
          {prefix}
        </span>
      )}
      <span className="roll-cur" aria-hidden="true">
        $
      </span>
      {digits.map((d, i) => {
        const fromRight = digits.length - i; // stable slot identity across values of equal length
        return (
          <span className="roll-slot" key={`slot-${fromRight}`} aria-hidden="true">
            <span className="roll-reel" style={{ transform: `translate3d(0, ${-Number(d) * 10}%, 0)`, transitionDelay: `${i * 70}ms` }}>
              {"0123456789".split("").map((n) => (
                <span key={n}>{n}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

/* ───────── One card ───────── */
function TierCard({ tier, license, index }: { tier: PricingTier; license: License; index: number }) {
  const { buy } = useCheckout();
  const cardRef = useRef<HTMLElement>(null);
  const frame = useRef(0);
  const featured = tier.kind === FEATURED;
  const Icon = ICONS[tier.kind];
  const client = license === "client";
  const price = client ? tier.clientPrice : tier.price;
  const priceId = client ? tier.clientPriceId : tier.priceId;

  // Pointer spotlight: write CSS vars once per frame; the glow layer moves by transform only.
  const onMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--mx", `${x}px`);
      el.style.setProperty("--my", `${y}px`);
    });
  }, []);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const onBuy = useCallback(() => {
    if (tier.kind === "template") {
      document.getElementById("templates")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    buy(priceId, client ? `${tier.name} (client license)` : tier.name);
  }, [buy, client, priceId, tier.kind, tier.name]);

  const card = (
    <article className="pc" ref={cardRef} onPointerMove={onMove}>
      <span className="pc-spot" aria-hidden="true" />
      <Icon className="pc-decor" aria-hidden="true" strokeWidth={0.75} />
      <header className="pc-head">
        <h3>{tier.name}</h3>
        <p>{tier.summary}</p>
      </header>

      <div className="pc-price">
        <RollingPrice value={price} prefix={tier.kind === "template" ? "From " : undefined} />
        <span className="pc-per">
          <span className={client ? "" : "is-on"}>one-time</span>
          <span className={client ? "is-on" : ""}>one-time, client use</span>
        </span>
      </div>

      <div className="pc-list">
        <p className="pc-list-title">What&apos;s included:</p>
        <ul role="list">
          {tier.includes.map((x, i) => (
            <li key={x} style={{ "--d": `${index * 90 + i * 45 + 260}ms` } as React.CSSProperties}>
              <Check aria-hidden="true" />
              {x}
            </li>
          ))}
          <li className={`pc-extra${client ? " is-open" : ""}`} aria-hidden={!client}>
            <span>
              <Check aria-hidden="true" />
              Deliver it to a paying client
            </span>
          </li>
        </ul>
      </div>

      <button type="button" className={`pc-cta${featured ? " pc-cta-main" : ""}`} onClick={onBuy}>
        {featured && (
          <span className="sparks" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        )}
        <span className="pc-cta-label">
          {tier.kind === "template" ? "Choose a template" : `Buy ${tier.name.toLowerCase()}`}
          <ArrowRight aria-hidden="true" />
        </span>
      </button>
    </article>
  );

  return (
    <li className={`pc-wrap${featured ? " is-featured" : ""}`} style={{ "--i": index } as React.CSSProperties}>
      {featured ? (
        <div className="pc-ring">
          <span className="pc-ring-spin" aria-hidden="true" />
          <p className="pc-flag">Most requested</p>
          {card}
        </div>
      ) : (
        card
      )}
    </li>
  );
}

/* ───────── Section ───────── */
export function Pricing({ tiers }: { tiers: PricingTier[] }) {
  const [license, setLicense] = useState<License>("personal");
  const ref = useRef<HTMLElement>(null);

  // Reveal once when the section scrolls in.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("is-in");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -25% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="pricing" id="pricing" aria-labelledby="pricing-title" ref={ref}>
      <div className="pricing-glow" aria-hidden="true" />
      <div className="container">
        <header className="pricing-head">
          <h2 id="pricing-title">Choose your plan</h2>
          <p>Pay once through Paddle. No subscriptions, and sales tax or VAT is worked out at checkout.</p>
        </header>

        <div className="lic" role="radiogroup" aria-label="License">
          <span className={`lic-pill${license === "client" ? " is-right" : ""}`} aria-hidden="true" />
          <button type="button" role="radio" aria-checked={license === "personal"} onClick={() => setLicense("personal")}>
            For my business
          </button>
          <button type="button" role="radio" aria-checked={license === "client"} onClick={() => setLicense("client")}>
            For client work <span className="lic-tag">Resell</span>
          </button>
        </div>

        <ul className="pc-grid" role="list">
          {tiers.map((t, i) => (
            <TierCard key={t.id} tier={t} license={license} index={i} />
          ))}
        </ul>

        <div className="pc-custom">
          <p>
            <b>Need something else?</b> Describe your project and get a fixed quote within 2 working days.
          </p>
          <a className="btn btn-secondary btn-sm" href="#custom">
            Describe your project
          </a>
        </div>

        <p className="pricing-trust">
          <ShieldCheck aria-hidden="true" /> Secure checkout by Paddle
          <Receipt aria-hidden="true" /> Invoice emailed after payment
        </p>
      </div>
    </section>
  );
}
