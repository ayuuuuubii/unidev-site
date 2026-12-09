import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { siAndroid, siApple } from "simple-icons";
import { PromptHero } from "@/components/studio/PromptHero";
import { Assemble } from "@/components/studio/Assemble";
import { Magnetic } from "@/components/studio/Magnetic";
import { StudioReveals } from "@/components/studio/StudioReveals";
import { StudioPricing } from "@/components/studio/StudioPricing";
import { CLOSING, FAQ, GALLERY, PHONES, PRICING, STEPS } from "@/components/studio/site-config";

// All words, images and prices on this page come from components/studio/site-config.ts.

function BrandIcon({ icon }: { icon: { path: string } }) {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="currentColor">
      <path d={icon.path} />
    </svg>
  );
}

export default function StudioHome() {
  return (
    <>
      <PromptHero />

      <Assemble />

      <section className="st-made st-sheet" id="gallery" aria-labelledby="made-title">
        <div className="st-section-head" data-reveal>
          <h2 id="made-title">{GALLERY.title}</h2>
          <p className="st-lead">{GALLERY.lead}</p>
        </div>
        <ul className="st-grid" data-stagger>
          {GALLERY.items.map((m) => (
            <li key={m.src} className="st-card">
              <div className="st-card-media">
                <div className="st-phone">
                  <Image src={m.src} alt={m.alt} width={390} height={844} sizes="(max-width: 900px) 45vw, 220px" />
                </div>
              </div>
              <div className="st-card-body">
                <h3>{m.title}</h3>
                <p className="st-card-kind">{m.kind}</p>
                <p className="st-card-brief">“{m.brief}”</p>
                {m.href && <a className="st-demo-link" href={m.href} aria-label={`Open ${m.title} demo`}>Open demo <span aria-hidden="true">↗</span></a>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="st-how st-sheet" id="connect" aria-labelledby="how-title">
        <h2 id="how-title" data-reveal>
          {STEPS.title}
        </h2>
        <ol data-stagger>
          {STEPS.items.map(({ title, text }, i) => (
            <li key={title}>
              <span className="st-step-n" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="st-duo-section st-sheet" id="phones" aria-labelledby="duo-title">
        <div className="st-duo-text" data-reveal>
          <h2 id="duo-title">{PHONES.title}</h2>
          <p className="st-lead">{PHONES.lead}</p>
        </div>
        <div className="st-duo" data-spread>
          <figure>
            <div className="st-phone st-phone-ios">
              <Image src={PHONES.ios.src} alt={PHONES.ios.alt} width={390} height={844} sizes="220px" />
            </div>
            <figcaption>
              <BrandIcon icon={siApple} /> iOS
            </figcaption>
          </figure>
          <figure>
            <div className="st-phone st-phone-android">
              <Image src={PHONES.android.src} alt={PHONES.android.alt} width={390} height={844} sizes="220px" />
            </div>
            <figcaption>
              <BrandIcon icon={siAndroid} /> Android
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="st-pricing st-sheet" id="pricing" aria-labelledby="pricing-title">
        <div className="st-section-head st-center" data-reveal>
          <h2 id="pricing-title">{PRICING.title}</h2>
          <p className="st-lead">{PRICING.lead}</p>
        </div>
        <StudioPricing />
        <p className="st-fine" data-reveal>
          {PRICING.fine}
        </p>
      </section>

      <section className="st-docs st-sheet" id="docs" aria-labelledby="docs-title">
        <h2 id="docs-title" data-reveal>
          {FAQ.title}
        </h2>
        <dl data-stagger>
          {FAQ.items.map((d) => (
            <div key={d.q}>
              <dt>{d.q}</dt>
              <dd>{d.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="st-close st-sheet" aria-labelledby="close-title" data-reveal>
        <h2 id="close-title">{CLOSING.title}</h2>
        <Magnetic>
          <a href="#prompt" className="st-btn st-btn-primary st-btn-lg">
            {CLOSING.cta}
            <ArrowRight aria-hidden="true" size={18} strokeWidth={2.2} className="st-btn-icon" />
          </a>
        </Magnetic>
      </section>

      <StudioReveals />
    </>
  );
}
