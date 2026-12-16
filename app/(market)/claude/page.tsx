import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { FigmaIcon } from "@/components/market/FigmaIcon";
import { AgentGuide } from "@/components/market/AgentGuide";
import { AgentStack } from "@/components/market/AgentIcons";
import { mcpUrl } from "@/lib/mcp";
import { Shape } from "@/components/u/Shape";

export const metadata: Metadata = {
  title: "uniDev MCP: connect your AI agent",
  description: "Connect Claude, Codex, OpenCode, Cursor, Gemini CLI or GitHub Copilot to your uniDev account and let it rebrand your app designs, fill them with your data and build on the code.",
};

/** Public guide: what a subscription gives you (code, Figma, your AI agent) and how to connect an agent. */
export default function AgentsPage() {
  return (
    <div className="mk-wrap" style={{ paddingBlock: "clamp(36px, 6vw, 88px)", maxWidth: 860, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 20 }}>
      <header className="mk-agents-head">
        <Shape shape="key" className="mk-agents-shape" />
        <h1 className="mk-h2">uniDev MCP for your AI agent</h1>
        <p style={{ color: "var(--mk-ink-2)", fontSize: 18, maxWidth: 660 }}>
          With uniDev Pro, every app you make in uniDev Studio comes three ways. Download the code, export it to Figma,
          or connect the AI agent you already use and let it adapt the design to your brand and your data.
        </p>
        <figure className="mk-agents-loop" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- 3 KB pixel sprite */}
          <img src="/studio/loop/loop-hang-sleep.webp" alt="" />
          <figcaption><b>LOOP</b> I&apos;m in charge of sleep mode.</figcaption>
        </figure>
      </header>

      <div className="mk-ways">
        <div className="mk-way"><Download aria-hidden="true" /><h2>Code</h2><p>A project that runs on localhost (Next.js and Expo), ready to edit.</p></div>
        <div className="mk-way"><FigmaIcon aria-hidden="true" /><h2>Figma</h2><p>The screens as a Figma file, to keep designing in your own workspace.</p></div>
        <div className="mk-way"><AgentStack className="mk-way-agents" /><h2>Your AI agent</h2><p>Claude, Codex, OpenCode, Cursor, Gemini or Copilot reads your designs and builds on them.</p></div>
      </div>

      <section className="mk-box">
        <h2>What your agent gets in uniDev</h2>
        <p style={{ color: "var(--mk-ink-2)" }}>Your agent does the work with your own AI account. uniDev gives it our method, our knowledge and our parts, and keeps the result in your Studio.</p>
        <ul className="mk-agent-gets">
          <li><b>uniDev Skills</b><span>Our step-by-step methods: Mobile App Designer, Mobile UX Flow, Design System Architect, Visual Quality Auditor, React Native Implementation. In Claude Code they show up as commands.</span></li>
          <li><b>Knowledge Base</b><span>120 rules on mobile UI/UX, accessibility, navigation, states, design systems, styles and React Native. Your agent reads only what the task needs.</span></li>
          <li><b>Library</b><span>Open-source components, icons, fonts and colors, and our React Native motion effects with their code.</span></li>
          <li><b>Your Studio</b><span>Your agent creates apps and changes them. Each change is a new version you see in the Studio right away, with Undo.</span></li>
          <li><b>Token counter</b><span>Before each generation your agent tells you about how many tokens it will cost, and the Studio shows the tokens of every version.</span></li>
        </ul>
      </section>

      <section className="mk-box">
        <h2>Who does what</h2>
        <ul className="mk-agent-gets">
          <li><b>Your AI (Claude, ChatGPT, Cursor…)</b><span>Does the thinking and writes the code, on the AI account you already pay for. You don&apos;t pay twice for tokens.</span></li>
          <li><b>uniDev</b><span>Gives your AI the design taste it lacks: the mobile library, the Skills, the rules, a new app kit every month, and Studio to see and edit the screens. With website → app, uniDev also reads your site and designs the app from your brand.</span></li>
          <li><b>You</b><span>Say what you want, pick the design you like, and ship it.</span></li>
        </ul>
      </section>

      <AgentGuide url={mcpUrl()} example="your app design" />

      <section className="mk-box" style={{ gap: 12 }}>
        <h2>Not subscribed yet?</h2>
        <p style={{ color: "var(--mk-ink-2)" }}>Start free with two generations. uniDev Pro adds the MCP connector, the full library, a new app kit every month and website → app.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link className="mk-btn mk-btn-lime" href="/pro">See uniDev Pro</Link>
          <Link className="mk-btn mk-btn-line" href="/account/claude">Open my agent guide</Link>
        </div>
      </section>
    </div>
  );
}
