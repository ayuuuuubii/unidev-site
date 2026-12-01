"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, FolderArchive, Layers, LayoutTemplate, Receipt, ShieldCheck } from "lucide-react";
import { useCheckout } from "@/components/Checkout";

export type PricingTier = {
  id: string;
  name: string;
  summary: string;
  includes: string[];
  price: number;
  prefix?: string;
  priceId?: string;
  featured?: boolean;
  /** "templates" scrolls to the template list, "buy" opens Paddle checkout. */
  action: "templates" | "buy";
};

const ICONS: Record<string, typeof LayoutTemplate> = { single: LayoutTemplate, bundle: Layers, "bundle-client": FolderArchive };

/* ───────── Rolling price: each digit is a 0–9 reel moved with transform only ───────── */
function RollingPrice({ value, prefix, armed }: { value: number; prefix?: string; armed: boolean }) {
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
      {digits.map((d, i) => (
        <span className="roll-slot" key={`slot-${digits.length - i}`} aria-hidden="true">
          <span
            className="roll-reel"
            style={{ transform: `translate3d(0, ${armed ? -Number(d) * 10 : 0}%, 0)`, transitionDelay: `${i * 90}ms` }}
          >
            {"0123456789".split("").map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

/* ───────── One card ───────── */
function TierCard({ tier, index, armed }: { tier: PricingTier; index: number; armed: boolean }) {
  const { buy } = useCheckout();
  const cardRef = useRef<HTMLElement>(null);
  const frame = useRef(0);
  const Icon = ICONS[tier.id] ?? LayoutTemplate;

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
    if (tier.action === "templates") {
      document.getElementById("templates")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    buy(tier.priceId, tier.name);
  }, [buy, tier.action, tier.name, tier.priceId]);

  const card = (
    <article className="pc" ref={cardRef} onPointerMove={onMove}>
      <span className="pc-spot" aria-hidden="true" />
      <Icon className="pc-decor" aria-hidden="true" strokeWidth={0.75} />
      <header className="pc-head">
        <h3>{tier.name}</h3>
        <p>{tier.summary}</p>
      </header>

      <div className="pc-price">
        <RollingPrice value={tier.price} prefix={tier.prefix} armed={armed} />
        <span className="pc-per">
          <span className="is-on">one-time</span>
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
        </ul>
      </div>

      <button type="button" className={`pc-cta${tier.featured ? " pc-cta-main" : ""}`} onClick={onBuy}>
        {tier.featured && (
          <span className="sparks" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        )}
        <span className="pc-cta-label">
          {tier.action === "templates" ? "Choose a template" : `Buy for $${tier.price}`}
          <ArrowRight aria-hidden="true" />
        </span>
      </button>
    </article>
  );

  return (
    <li className={`pc-wrap${tier.featured ? " is-featured" : ""}`} style={{ "--i": index } as React.CSSProperties}>
      {tier.featured ? (
        <div className="pc-ring">
          <span className="pc-ring-spin" aria-hidden="true" />
          <p className="pc-flag">Best value</p>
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
  const [armed, setArmed] = useState(false);
  const ref = useRef<HTMLElement>(null);

  // Reveal once when the section scrolls in; the prices roll up from zero at the same moment.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("is-in");
          setArmed(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -25% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Put the featured tier in the middle, like the reference layout.
  const ordered = [...tiers];
  const f = ordered.findIndex((t) => t.featured);
  if (f > -1 && ordered.length === 3 && f !== 1) [ordered[1], ordered[f]] = [ordered[f], ordered[1]];

  return (
    <section className="pricing" id="pricing" aria-labelledby="pricing-title" ref={ref}>
      <div className="pricing-glow" aria-hidden="true" />
      <div className="container">
        <header className="pricing-head">
          <h2 id="pricing-title">Choose your plan</h2>
          <p>Pay once through Paddle. No subscriptions, and sales tax or VAT is worked out at checkout.</p>
        </header>

        <ul className="pc-grid" role="list">
          {ordered.map((t, i) => (
            <TierCard key={t.id} tier={t} index={i} armed={armed} />
          ))}
        </ul>

        <p className="pricing-trust">
          <ShieldCheck aria-hidden="true" /> Secure checkout by Paddle
          <Receipt aria-hidden="true" /> Invoice emailed after payment
        </p>
      </div>
    </section>
  );
}
