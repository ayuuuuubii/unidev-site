import type { Metadata } from "next";
import { UHeader } from "@/components/u/UHeader";
import { UHero } from "@/components/u/UHero";
import { UMotion } from "@/components/u/UMotion";
import { UReveal, USentence, UTools, ULogos, UShowcase, UFooter } from "@/components/u/USections";
import { UPricing, UFaq } from "@/components/u/UPricing";
import { StudioPortal } from "@/components/studio-app/StudioPortal";
import { getHomeDoc } from "@/components/home/load";
import { withDefaults } from "@/components/home/doc";
import "@/components/u/tw.css";
import "@/components/u/u.css";

export const metadata: Metadata = {
  title: { absolute: "uniDev Studio: build iPhone and Android apps with AI" },
  description: "Describe your app in plain language. uniDev Studio designs it, previews it on iPhone and Android, and gives you the Figma file and React Native code.",
};

// Hides the parts GSAP animates before the first paint (only when motion is allowed). It is a style tag in <head>,
// so the server HTML and React's markup stay identical; it removes itself after 4 s in case GSAP never runs.
const PREPAINT = `(function(){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;var s=document.createElement("style");s.textContent=".u-mega,.u-in,.u-deco,[data-u-wait]{visibility:hidden}";document.head.appendChild(s);setTimeout(function(){s.remove()},4000)})()`;

/** The home page in the redesign's look. Plans and questions still come from the home document the editor publishes. */
export default async function Home() {
  const doc = await getHomeDoc();
  const find = (t: string) => { const s = doc.sections.find((x) => x.type === t && !x.hidden); return s && withDefaults(s); };
  const pricing = find("pricing");
  const faq = find("faq");
  return (
    <div className="u">
      <script dangerouslySetInnerHTML={{ __html: PREPAINT }} />
      <UHeader />
      <main id="main">
        <UHero />
        <UReveal />
        <USentence />
        <UTools />
        <ULogos />
        <UShowcase />
        {pricing && <UPricing s={pricing} />}
        {faq && <UFaq s={faq} />}
      </main>
      <UFooter />
      <UMotion />
      <StudioPortal />
    </div>
  );
}
