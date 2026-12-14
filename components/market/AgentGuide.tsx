"use client";

import { useState } from "react";
import { CopyField } from "@/components/market/CopyField";
import { AgentIcon, type AgentId } from "@/components/market/AgentIcons";

/**
 * Step-by-step guide for connecting an AI agent to uniDev, one tab per agent. Shown on the public /claude page and in
 * the account. Every agent talks to the same uniDev MCP server and signs in with the customer's uniDev account.
 */
type Agent = { id: AgentId; name: string; where: string; steps: (url: string) => React.ReactNode };

const AGENTS: Agent[] = [
  {
    id: "claude", name: "Claude", where: "App and Claude Code",
    steps: (url) => (
      <>
        <h3>In the Claude app (web, desktop or mobile)</h3>
        <ol className="mk-howto">
          <li>Open <a className="mk-link" href="https://claude.ai/settings/connectors" target="_blank" rel="noreferrer">claude.ai → Settings → Connectors</a>.</li>
          <li>Press <strong>Add custom connector</strong>, name it <strong>uniDev</strong> and paste the address above.</li>
          <li>Press <strong>Connect</strong>, sign in with your uniDev account and press <strong>Allow access</strong>.</li>
        </ol>
        <h3>In Claude Code</h3>
        <CopyField value={`claude mcp add --transport http unidev ${url}`} label="Claude Code command" />
        <ol className="mk-howto"><li>Start Claude Code, type <code>/mcp</code>, choose <strong>unidev</strong> and sign in.</li></ol>
      </>
    ),
  },
  {
    id: "codex", name: "Codex", where: "OpenAI Codex CLI and IDE",
    steps: (url) => (
      <>
        <ol className="mk-howto"><li>Add uniDev to Codex:</li></ol>
        <CopyField value={`codex mcp add unidev --url ${url}`} label="Codex command" />
        <ol className="mk-howto" start={2}><li>Sign in with your uniDev account:</li></ol>
        <CopyField value="codex mcp login unidev" label="Codex sign-in command" />
        <ol className="mk-howto" start={3}><li>Start Codex and ask it what&apos;s in your uniDev account.</li></ol>
      </>
    ),
  },
  {
    id: "opencode", name: "OpenCode", where: "Terminal agent",
    steps: (url) => (
      <>
        <ol className="mk-howto"><li>Add this to <code>opencode.json</code> in your project (or your global OpenCode config):</li></ol>
        <CopyField value={`{ "mcp": { "unidev": { "type": "remote", "url": "${url}" } } }`} label="OpenCode config" />
        <ol className="mk-howto" start={2}><li>Sign in with your uniDev account:</li></ol>
        <CopyField value="opencode mcp auth unidev" label="OpenCode sign-in command" />
      </>
    ),
  },
  {
    id: "cursor", name: "Cursor", where: "Editor",
    steps: (url) => (
      <>
        <ol className="mk-howto"><li>Add this to <code>.cursor/mcp.json</code> in your project (or <strong>Settings → MCP</strong>):</li></ol>
        <CopyField value={`{ "mcpServers": { "unidev": { "url": "${url}" } } }`} label="Cursor config" />
        <ol className="mk-howto" start={2}><li>Cursor shows <strong>Needs login</strong> next to uniDev: press it and sign in with your uniDev account.</li></ol>
      </>
    ),
  },
  {
    id: "gemini", name: "Gemini CLI", where: "Google's terminal agent",
    steps: (url) => (
      <>
        <ol className="mk-howto"><li>Add uniDev to Gemini CLI:</li></ol>
        <CopyField value={`gemini mcp add --transport http unidev ${url}`} label="Gemini CLI command" />
        <ol className="mk-howto" start={2}><li>Start Gemini CLI, type <code>/mcp auth unidev</code> and sign in.</li></ol>
      </>
    ),
  },
  {
    id: "copilot", name: "GitHub Copilot", where: "VS Code agent mode",
    steps: (url) => (
      <>
        <ol className="mk-howto"><li>Add this to <code>.vscode/mcp.json</code> in your project:</li></ol>
        <CopyField value={`{ "servers": { "unidev": { "type": "http", "url": "${url}" } } }`} label="VS Code config" />
        <ol className="mk-howto" start={2}><li>Press <strong>Start</strong> above the uniDev entry and sign in when VS Code asks.</li></ol>
      </>
    ),
  },
];

export function AgentGuide({ url, example }: { url: string; example: string }) {
  const [active, setActive] = useState<AgentId>("claude");
  const agent = AGENTS.find((a) => a.id === active)!;
  return (
    <>
      <section className="mk-box">
        <h2>Your uniDev connector address</h2>
        <p style={{ color: "var(--mk-ink-2)" }}>Add this address to your AI agent once. It then asks you to sign in to uniDev and allow access. It only sees what&apos;s in your own uniDev account, and it can only read it: it can&apos;t pay for anything or change your account.</p>
        <CopyField value={url} label="uniDev connector address" />
      </section>

      <section className="mk-box">
        <h2>Pick your agent</h2>
        <div className="mk-agents" role="tablist" aria-label="AI agents">
          {AGENTS.map((a) => (
            <button key={a.id} type="button" role="tab" id={`agent-${a.id}`} aria-selected={a.id === active} aria-controls="agent-panel" className="mk-agent" onClick={() => setActive(a.id)}>
              <AgentIcon id={a.id} />
              <b>{a.name}</b>
              <small>{a.where}</small>
            </button>
          ))}
        </div>
        <div id="agent-panel" role="tabpanel" aria-labelledby={`agent-${agent.id}`} className="mk-agent-panel">
          {agent.steps(url)}
        </div>
      </section>

      <section className="mk-box">
        <h2>Things you can ask</h2>
        <ul className="mk-howto">
          <li>&ldquo;Design a meal-planning app with uniDev. How many tokens will it cost?&rdquo;</li>
          <li>&ldquo;Open my app in uniDev and make the checkout screen clearer, using uniDev&apos;s rules for forms.&rdquo;</li>
          <li>&ldquo;Take {example} and rebrand it for my bakery. Here are our name, colours and menu.&rdquo;</li>
          <li>&ldquo;Read the home screen of {example} and fill it with the data from this spreadsheet.&rdquo;</li>
          <li>In a coding agent: &ldquo;Download {example} into this folder and connect it to my API.&rdquo;</li>
        </ul>
      </section>
    </>
  );
}
