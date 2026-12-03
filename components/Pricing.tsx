"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, FolderArchive, Gift, Layers, LayoutTemplate, Receipt, ShieldCheck, Smartphone } from "lucide-react";
import { useCheckout } from "@/components/Checkout";
import { LEGAL } from "@/lib/legal";

export type PricingTier = {
  id: string;
  name: string;
  summary: string;
  includes: string[];
  price: number;
  prefix?: string;
  priceId?: string;
  featured?: boolean;
  /** Full price before an offer, shown struck through. */
  was?: number;
  /** Text on the ring above the featured card. */
  flag?: string;
  /** "templates" and "apps" scroll to that list, "buy" opens checkout (or an order email while no price is set). */
  action: "templates" | "apps" | "buy";
};

export type PricingGroup = { id: string; label: string; tag?: string; tiers: PricingTier[] };

const ICONS: Record<string, typeof LayoutTemplate> = {
  single: LayoutTemplate,
  bundle: Layers,
  "bundle-client": FolderArchive,
  "app-single": Smartphone,
  "app-3for2": Gift,
  "app-all6": Gift,
  "app-everything": Layers,
};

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
    if (tier.action !== "buy") {
      // On the homepage the list is below; on /pricing it lives on the homepage.
      const list = document.getElementById(tier.action);
      if (list) list.scrollIntoView({ behavior: "smooth" });
      else window.location.href = `/#${tier.action}`;
      return;
    }
    if (!tier.priceId) {
      // Not on checkout yet: open an email to order it instead of a dead button.
      window.location.href = `mailto:${LEGAL.email}?subject=${encodeURIComponent(`Order: ${tier.name} ($${tier.price})`)}`;
      return;
    }
    buy(tier.priceId, tier.name);
  }, [buy, tier.action, tier.name, tier.price, tier.priceId]);

  const label =
    tier.action === "templates"
      ? "Choose a template"
      : tier.action === "apps"
        ? "Choose an app"
        : tier.priceId
          ? `Buy for $${tier.price}`
          : `Order for $${tier.price}`;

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
          <span className="is-on">
            {tier.was && (
              <>
                <s className="pc-was" aria-label={`was $${tier.was}`}>${tier.was}</s>{" "}
              </>
            )}
            one-time
          </span>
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
          {label}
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
          <p className="pc-flag">{tier.flag ?? "Best value"}</p>
          {card}
        </div>
      ) : (
        card
      )}
    </li>
  );
}

/* ───────── Section ───────── */
export function Pricing({ groups }: { groups: PricingGroup[] }) {
  const [armed, setArmed] = useState(false);
  const [active, setActive] = useState(0);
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

  // Switching group: the new cards mount with their reels at zero, then roll up to the new prices.
  const pick = useCallback((i: number) => {
    setActive(i);
    setArmed(false);
    requestAnimationFrame(() => requestAnimationFrame(() => setArmed(true)));
  }, []);

  // Put the featured tier in the middle.
  const ordered = [...groups[active].tiers];
  const f = ordered.findIndex((t) => t.featured);
  if (f > -1 && ordered.length === 3 && f !== 1) [ordered[1], ordered[f]] = [ordered[f], ordered[1]];

  return (
    <section className="pricing" id="pricing" aria-labelledby="pricing-title" ref={ref}>
      <div className="pricing-glow" aria-hidden="true" />
      <div className="container">
        <header className="pricing-head">
          <h2 id="pricing-title">Choose your plan</h2>
          <p>Pay once. No subscriptions, and sales tax or VAT is worked out at checkout.</p>
        </header>

        {groups.length > 1 && (
          <div className="lic" role="radiogroup" aria-label="What you are buying">
            <span className={`lic-pill${active === 1 ? " is-right" : ""}`} aria-hidden="true" />
            {groups.map((g, i) => (
              <button key={g.id} type="button" role="radio" aria-checked={active === i} onClick={() => pick(i)}>
                {g.label}
                {g.tag && <span className="lic-tag">{g.tag}</span>}
              </button>
            ))}
          </div>
        )}

        <ul className={`pc-grid${ordered.length === 4 ? " pc-grid-4" : ""}`} role="list" key={groups[active].id}>
          {ordered.map((t, i) => (
            <TierCard key={t.id} tier={t} index={i} armed={armed} />
          ))}
        </ul>

        <p className="pricing-trust">
          <ShieldCheck aria-hidden="true" /> Secure checkout
          <Receipt aria-hidden="true" /> Invoice emailed after payment
        </p>
      </div>
    </section>
  );
}
