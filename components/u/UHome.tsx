import type { ComponentType } from "react";
import { UHeader } from "./UHeader";
import { UHero } from "./UHero";
import { UMotion } from "./UMotion";
import { UReveal, USentence, UTools, ULogos, UShowcase, UFooter } from "./USections";
import { UPricing, UFaq } from "./UPricing";
import { StudioPortal } from "../studio-app/StudioPortal";
import { compileStyles, U_TYPES, withDefaults, type HomeDoc, type Section, type SectionType } from "../home/doc";
import "./tw.css";
import "./u.css";

const SECTIONS: Partial<Record<SectionType, ComponentType<{ s: Section }>>> = {
  uhero: UHero, ureveal: UReveal, usentence: USentence, utools: UTools, ulogos: ULogos, ushowcase: UShowcase,
  pricing: UPricing, faq: UFaq, ufooter: UFooter,
};

/**
 * The redesigned home page, rendered from the home document: served at / and inside the live editor's canvas
 * (editing = true). The words come from the document; the design and the motion stay in the components.
 * Sections of the older design are skipped.
 */
export function UHome({ doc, editing = false }: { doc: HomeDoc; editing?: boolean }) {
  const visible = doc.sections.filter((s) => U_TYPES.includes(s.type) && (editing || !s.hidden)).map(withDefaults);
  const css = compileStyles(doc.styles);
  const footer = visible.find((s) => s.type === "ufooter");
  return (
    <div className="u" data-editing={editing || undefined}>
      {css && <style>{css}</style>}
      <UHeader />
      <main id="main">
        {visible.filter((s) => s !== footer).map((s) => {
          const C = SECTIONS[s.type]!;
          return s.hidden ? <div key={s.id} className="opacity-30" data-ek-hidden><C s={s} /></div> : <C key={s.id} s={s} />;
        })}
      </main>
      {footer && (footer.hidden ? <div className="opacity-30" data-ek-hidden><UFooter s={footer} /></div> : <UFooter s={footer} />)}
      <UMotion />
      {!editing && <StudioPortal />}
    </div>
  );
}
