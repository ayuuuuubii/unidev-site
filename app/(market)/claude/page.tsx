import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { ClaudeIcon } from "@/components/market/ClaudeIcon";
import { FigmaIcon } from "@/components/market/FigmaIcon";
import { ClaudeGuide } from "@/components/market/ClaudeGuide";
import { mcpUrl } from "@/lib/mcp";

export const metadata: Metadata = {
  title: "Use your designs with Claude",
  description: "Connect your own Claude to the uniDev designs you bought and let it rebrand them, fill them with your data and build on the code.",
};

/** Public tutorial: what a buyer gets (ZIP, Figma, Claude) and how to connect Claude. */
export default function ClaudePage() {
  return (
    <div className="mk-wrap" style={{ paddingBlock: "clamp(36px, 6vw, 88px)", maxWidth: 860, display: "grid", gap: 20 }}>
      <header style={{ display: "grid", gap: 12 }}>
        <h1 className="mk-h2">Use your designs with Claude</h1>
        <p style={{ color: "var(--mk-ink-2)", fontSize: 18, maxWidth: 640 }}>
          Every design you buy on uniDev comes three ways. Download the code, open the Figma file, or connect your own Claude
          and let it adapt the design to your brand and your data.
        </p>
      </header>

      <div className="mk-ways">
        <div className="mk-way"><Download aria-hidden="true" /><h2>Code</h2><p>A ZIP with the full project, ready to run and edit.</p></div>
        <div className="mk-way"><FigmaIcon aria-hidden="true" /><h2>Figma</h2><p>The design file, to duplicate into your own Figma workspace.</p></div>
        <div className="mk-way"><ClaudeIcon /><h2>Claude</h2><p>Claude reads your designs and rebuilds them for you, in chat or in Claude Code.</p></div>
      </div>

      <ClaudeGuide url={mcpUrl()} example="your app design" />

      <section className="mk-box" style={{ gap: 12 }}>
        <h2>Already bought a design?</h2>
        <p style={{ color: "var(--mk-ink-2)" }}>Your account has the same guide, with your own designs as examples, and the ZIP and Figma buttons next to each purchase.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link className="mk-btn mk-btn-lime" href="/account/claude">Open my Claude guide</Link>
          <Link className="mk-btn mk-btn-line" href="/templates">Browse designs</Link>
        </div>
      </section>
    </div>
  );
}
