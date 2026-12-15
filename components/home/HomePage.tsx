import { Source_Serif_4 } from "next/font/google";
import type { ComponentType } from "react";
import { Nav } from "./Nav";
import { Hero } from "./Hero";
import { Layers } from "./Layers";
import { Gallery } from "./Gallery";
import { Features } from "./Features";
import { HowItWorks } from "./HowItWorks";
import { Mobile } from "./Mobile";
import { Pricing } from "./Pricing";
import { Faq } from "./Faq";
import { Closing } from "./Closing";
import { DeferredGradient, PAGE_GRADIENT } from "./Gradient";
import { compileStyles, withDefaults, type HomeDoc, type Section, type SectionType } from "./doc";
import "./home.css";
import { StudioPortal } from "../studio-app/StudioPortal";

const PAGE_BG =
  "linear-gradient(90deg, rgba(158,225,200,0.30) 0%, rgba(233,246,240,0) 52%, rgba(255,226,204,0.32) 100%), linear-gradient(180deg, #d6f0e4 0%, #e9f6f0 20%, #f3faf6 45%, #e4f4ec 70%, #f2faf6 100%)";

const serif = Source_Serif_4({ variable: "--font-home-serif", subsets: ["latin"], weight: ["500", "700"], display: "swap" });

export const SECTIONS: Partial<Record<SectionType, ComponentType<{ s: Section }>>> = {
  nav: Nav, hero: Hero, layers: Layers, gallery: Gallery, features: Features, how: HowItWorks, mobile: Mobile, pricing: Pricing, faq: Faq, closing: Closing,
};

/**
 * The home page, built from the Figma file "unidev exemple 1" (frame 30:6), rendered from a document (doc.ts).
 * Served at / and /studio, and inside the live editor's canvas (editing = true).
 */
export function HomePage({ doc, editing = false }: { doc: HomeDoc; editing?: boolean }) {
  const visible = doc.sections.filter((s) => editing || !s.hidden).map(withDefaults);
  const css = compileStyles(doc.styles);
  return (
    <div className={`home relative isolate ${serif.variable} bg-[#e9f6f0]`} data-editing={editing || undefined}>
      {/* One continuous background from the hero to the footer (Figma 100:2): two CSS gradients, the shader at 31% on top. */}
      {/* The shader is drawn at screen size and stays fixed behind the page: stretched over the whole page height
          (over 10,000 px) its canvas was scaled up and showed vertical streaks. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20" style={{ backgroundImage: PAGE_BG }} />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <DeferredGradient params={PAGE_GRADIENT} className="opacity-[0.22]" />
      </div>
      {css && <style>{css}</style>}
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <main id="main">
        {visible.map((s) => {
          const C = SECTIONS[s.type];
          if (!C) return null;
          return (
            <div key={s.id} className={s.hidden ? "opacity-30" : "contents"} data-ek-hidden={s.hidden || undefined}>
              <C s={s} />
            </div>
          );
        })}
      </main>
      {!editing && <StudioPortal />}
    </div>
  );
}
