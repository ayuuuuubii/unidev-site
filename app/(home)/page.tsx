import type { Metadata } from "next";
import { UHome } from "@/components/u/UHome";
import { getHomeDoc } from "@/components/home/load";

export const metadata: Metadata = {
  title: { absolute: "uniDev Studio: build iPhone and Android apps with AI" },
  description: "Describe your app in plain language. uniDev Studio designs it, previews it on iPhone and Android, and gives you the Figma file and React Native code.",
};

// Hides the parts GSAP animates before the first paint (only when motion is allowed). It is a style tag in <head>,
// so the server HTML and React's markup stay identical; it removes itself after 4 s in case GSAP never runs.
const PREPAINT = `(function(){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;var s=document.createElement("style");s.textContent=".u-mega,.u-in,.u-deco,[data-u-wait]{visibility:hidden}";document.head.appendChild(s);setTimeout(function(){s.remove()},4000)})()`;

/** The home page in the redesign's look, with its words from the home document the editor publishes. */
export default async function Home() {
  const doc = await getHomeDoc();
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: PREPAINT }} />
      <UHome doc={doc} />
    </>
  );
}
