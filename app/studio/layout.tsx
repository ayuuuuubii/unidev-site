import type { Metadata } from "next";
import Link from "next/link";
import { Schibsted_Grotesk, Silkscreen } from "next/font/google";
import { ArrowUpRight } from "lucide-react";
import { UniMini } from "@/components/studio/Uni";
import { StudioMotion } from "@/components/studio/StudioMotion";
import { PageBackground } from "@/components/studio/PageBackground";
import { StudioTweaks } from "@/components/studio/StudioTweaks";
import { SelectionCursor } from "@/components/studio/SelectionCursor";
import { THEME } from "@/components/studio/site-config";
import { themeVars } from "@/components/studio/tweaks";
import "./tw.css";
import "./studio.css";

const grotesk = Schibsted_Grotesk({ variable: "--font-studio", subsets: ["latin"], weight: ["400", "500", "700"], display: "swap" });
const pixel = Silkscreen({ variable: "--font-pixel", subsets: ["latin"], weight: "400", display: "swap" });

export const metadata: Metadata = {
  title: { absolute: "uniDev Studio: design your app with your own AI, from $20 a month" },
  description: "Describe your app. Your own Claude or Codex designs it with uniDev's design knowledge, and you see it on iPhone and Android.",
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`st ${grotesk.variable} ${pixel.variable}`} style={themeVars(THEME)} data-floats={THEME.floatingIcons ? "on" : "off"}>
      {/* The customer's shader gradient behind the whole page. Outside the smooth-scroll wrapper, so it stays fixed. */}
      <PageBackground />
      <SelectionCursor />
      {process.env.NODE_ENV === "development" && <StudioTweaks />}
      <a className="st-skip" href="#main">
        Skip to content
      </a>
      <header className="st-head">
        <Link href="/studio" className="st-brand" aria-label="uniDev Studio home">
          <UniMini className="st-brand-mark" />
          <span>
            uniDev <b>Studio</b>
          </span>
        </Link>
        <nav aria-label="Main" className="st-nav">
          <a href="#gallery">Gallery</a>
          <a href="#pricing">Pricing</a>
          <a href="#docs">Docs</a>
        </nav>
        <div className="st-head-actions">
          <Link href="/login" className="st-link">
            Sign in
          </Link>
          <a href="#prompt" className="st-btn st-btn-primary st-btn-sm">
            Start free
            <ArrowUpRight aria-hidden="true" size={16} strokeWidth={2.2} className="st-btn-icon" />
          </a>
        </div>
      </header>
      <StudioMotion>
        <main id="main">{children}</main>
        <footer className="st-foot">
          <div className="st-foot-top">
            <div className="st-foot-brand">
              <UniMini className="st-brand-mark" />
              <p>
                uniDev Studio
                <br />
                <span>Designs made with your own AI.</span>
              </p>
            </div>
            <nav aria-label="Studio">
              <h2>Studio</h2>
              <a href="#gallery">Gallery</a>
              <a href="#pricing">Pricing</a>
              <a href="#connect">Connect your AI</a>
            </nav>
            <nav aria-label="Docs">
              <h2>Docs</h2>
              <a href="#docs">Connect your AI</a>
              <a href="#docs">The uniDev connector</a>
              <a href="#docs">What a generation is</a>
              <a href="#docs">Privacy and keys</a>
            </nav>
            <nav aria-label="Legal">
              <h2>Legal</h2>
              <Link href="/terms">Terms</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/refunds">Refunds</Link>
            </nav>
          </div>
          <p className="st-foot-note">App images are included in your plan. For app and code generations you pay your AI provider directly.</p>
        </footer>
      </StudioMotion>
    </div>
  );
}
