"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PRICING } from "./site-config";

type Billing = "annual" | "monthly";

/** Pricing in the "sky frame" pattern (pat-pricing-sky-frame-001). Plans and prices live in site-config.ts (PRICING). */
export function StudioPricing() {
  const [billing, setBilling] = useState<Billing>("annual");
  const annual = billing === "annual";
  const { free, plans } = PRICING;

  return (
    <div className="st-price-wrap">
      <div className="st-toggle" role="radiogroup" aria-label="Billing period" data-reveal>
        <button type="button" role="radio" aria-checked={annual} className={annual ? "on" : undefined} onClick={() => setBilling("annual")}>
          Bill yearly <span className="st-save">{PRICING.yearlyBadge}</span>
        </button>
        <button type="button" role="radio" aria-checked={!annual} className={!annual ? "on" : undefined} onClick={() => setBilling("monthly")}>
          Bill monthly
        </button>
      </div>

      <div className="st-plans" data-stagger>
        <article className="st-plan">
          <h3>{free.name}</h3>
          <p className="st-plan-for">{free.for}</p>
          <p className="st-price">
            <span className="st-amount">$0</span>
          </p>
          <p className="st-billed">No card needed</p>
          <a href={free.href} className="st-btn st-btn-soft">
            {free.cta}
          </a>
          <PlanList label={`${free.name} includes`} items={free.features} />
        </article>

        {plans.map((p) => {
          const card = (
            <article className="st-plan" key={p.recommended ? undefined : p.name}>
              <h3>{p.name}</h3>
              <p className="st-plan-for">{p.for}</p>
              <p className="st-price" aria-live="polite">
                <span className="st-amount" key={billing}>
                  ${annual ? Math.round(p.yearly / 12) : p.monthly}
                </span>
                <span className="st-per">/month</span>
              </p>
              <p className="st-billed">{annual ? `$${p.yearly} billed once a year` : "Billed every month, cancel anytime"}</p>
              <Link href={p.href} className={`st-btn ${p.recommended ? "st-btn-primary" : "st-btn-soft"}`}>
                {p.cta}
                {p.recommended && <ArrowRight aria-hidden="true" size={17} strokeWidth={2.2} className="st-btn-icon" />}
              </Link>
              <PlanList label={`${p.name} includes`} items={p.features} />
            </article>
          );
          return p.recommended ? (
            <div className="st-plan-frame" key={p.name}>
              <p className="st-frame-tag">Recommended</p>
              {card}
            </div>
          ) : (
            card
          );
        })}
      </div>
    </div>
  );
}

function PlanList({ label, items }: { label: string; items: string[] }) {
  return (
    <ul className="st-plan-list" aria-label={label}>
      {items.map((f) => (
        <li key={f}>
          <Check aria-hidden="true" size={16} strokeWidth={2.4} /> {f}
        </li>
      ))}
    </ul>
  );
}
