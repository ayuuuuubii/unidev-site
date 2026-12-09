import { Source_Serif_4 } from "next/font/google";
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
import "./home.css";

const serif = Source_Serif_4({ variable: "--font-home-serif", subsets: ["latin"], weight: ["500", "700"], display: "swap" });

/** The home page, built from the Figma file "unidev exemple 1" (frame 30:6). Served at / and /studio. */
export function HomePage() {
  return (
    <div className={`home ${serif.variable} bg-[#1a10c8]`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Layers />
        <Gallery />
        <Features />
        <HowItWorks />
        <Mobile />
        <Pricing />
        <Faq />
      </main>
      <Closing />
    </div>
  );
}
