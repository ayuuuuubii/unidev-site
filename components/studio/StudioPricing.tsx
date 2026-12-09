"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PRICING } from "./site-config";

type Billing = "annual" | "monthly";

/** Pricing on a pastel gradient stage: three cards, the popular one lifted. Plans and prices live in site-config.ts (PRICING). */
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

      <div className="st-price-stage">
        <div className="st-plans" data-stagger>
          <article className="st-plan st-plan-free">
            <h3>
              <span className="st-plan-dot" aria-hidden="true" />
              {free.name}
            </h3>
            <p className="st-price">
              <span className="st-amount">$0</span>
              <span className="st-per">/mo</span>
            </p>
            <p className="st-billed">No card needed</p>
            <p className="st-plan-for">{free.for}</p>
            <a href={free.href} className="st-btn st-btn-line">
              {free.cta}
              <ArrowRight aria-hidden="true" size={17} strokeWidth={2.2} className="st-btn-icon" />
            </a>
            <PlanList label={`${free.name} includes`} items={free.features} />
          </article>

          {plans.map((p) => {
            const card = (
              <article className={`st-plan st-plan-${p.name.toLowerCase()}`} key={p.recommended ? undefined : p.name}>
                <h3>
                  <span className="st-plan-dot" aria-hidden="true" />
                  {p.name}
                </h3>
                <p className="st-price" aria-live="polite">
                  <span className="st-amount" key={billing}>
                    ${annual ? Math.round(p.yearly / 12) : p.monthly}
                  </span>
                  <span className="st-per">/mo</span>
                </p>
                <p className="st-billed">{annual ? `$${p.yearly} billed once a year` : "Billed every month, cancel anytime"}</p>
                <p className="st-plan-for">{p.for}</p>
                <Link href={p.href} className={`st-btn ${p.recommended ? "st-btn-ink" : "st-btn-line"}`}>
                  {p.cta}
                  <ArrowRight aria-hidden="true" size={17} strokeWidth={2.2} className="st-btn-icon" />
                </Link>
                <PlanList label={`${p.name} includes`} items={p.features} />
              </article>
            );
            return p.recommended ? (
              <div className="st-plan-frame" key={p.name}>
                <p className="st-frame-tag">Most popular</p>
                {card}
              </div>
            ) : (
              card
            );
          })}
        </div>
      </div>
    </div>
  );
}

function PlanList({ label, items }: { label: string; items: string[] }) {
  return (
    <ul className="st-plan-list" aria-label={label}>
      {items.map((f) => (
        <li key={f}>
          <span className="st-tick" aria-hidden="true">
            <Check size={10} strokeWidth={3.2} />
          </span>
          {f}
        </li>
      ))}
    </ul>
  );
}
