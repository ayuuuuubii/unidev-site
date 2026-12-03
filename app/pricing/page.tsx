import type { Metadata } from "next";
import { Pricing } from "@/components/Pricing";
import { Tutorial } from "@/components/Tutorial";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { appOffers, bundles, templates } from "@/lib/catalog";
import "../studio.css";
import "../ribbon.css";
import "../workbench.css";
import "../tutorial.css";

export const metadata: Metadata = {
  title: "Pricing: uniDev app designs and website templates",
  description: "One app design is $79, all six are $237. Website templates from $39. Pay once, then watch how a purchase works from checkout to your folder.",
};

export default function PricingPage() {
  return (
    <div className="studio studio-pricing" id="top">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        <Pricing
          groups={[
            {
              id: "apps",
              label: "App designs",
              tag: "Half price",
              tiers: appOffers.map((o) => ({
                ...o,
                flag: o.featured ? "All 6, half price" : undefined,
                action: o.id === "app-single" ? ("apps" as const) : ("buy" as const),
              })),
            },
            {
              id: "templates",
              label: "Website templates",
              tiers: [
                {
                  id: "single",
                  name: "Single template",
                  summary: "One finished website. Download the ZIP and host it anywhere.",
                  includes: ["Complete source code as a ZIP", "No monthly platform fee", "Light and dark themes", "Setup guide included"],
                  price: Math.min(...templates.map((t) => t.price)),
                  prefix: "From ",
                  action: "templates" as const,
                },
                ...bundles.map((b) => ({
                  id: b.id,
                  name: b.name,
                  summary: b.summary,
                  includes: b.includes,
                  price: b.price,
                  priceId: b.priceId,
                  featured: b.featured,
                  action: "buy" as const,
                })),
              ],
            },
          ]}
        />
        <Tutorial />
      </main>
      <SiteFooter />
    </div>
  );
}
