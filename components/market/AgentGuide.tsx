"use client";

import { useEffect, useState } from "react";
import { CopyField } from "@/components/market/CopyField";
import { AgentIcon, type AgentId } from "@/components/market/AgentIcons";

/**
 * Step-by-step guide for connecting an AI agent to uniDev, one tab per agent. Shown on the public /claude page and in
 * the account. Every agent talks to the same uniDev MCP server and signs in with the customer's uniDev account.
 * Cursor and VS Code install from a link in one click; terminal agents take one command; a signed-in customer sees
 * "Connected" as soon as their agent reaches uniDev.
 */
type Agent = { id: AgentId; name: string; where: string; steps: (url: string) => React.ReactNode };

const cursorLink = (url: string) => `cursor://anysphere.cursor-deeplink/mcp/install?name=unidev&config=${encodeURIComponent(btoa(JSON.stringify({ url })))}`;
const vscodeLink = (url: string) => `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: "unidev", type: "http", url }))}`;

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
        <ol className="mk-howto"><li>Run it in your terminal, then in Claude Code type <code>/mcp</code> and sign in to <strong>unidev</strong>.</li></ol>
      </>
    ),
  },
  {
    id: "codex", name: "Codex", where: "OpenAI Codex CLI and IDE",
    steps: (url) => (
      <>
        <CopyField value={`codex mcp add unidev --url ${url}; codex mcp login unidev`} label="Codex command" />
        <ol className="mk-howto"><li>Run it in your terminal. Your browser opens: sign in to uniDev and allow access. Done.</li></ol>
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
        <a className="mk-btn mk-btn-ink" href={cursorLink(url)}><AgentIcon id="cursor" /> Add to Cursor</a>
        <ol className="mk-howto"><li>Cursor opens and asks to install uniDev: press <strong>Install</strong>.</li><li>Press <strong>Needs login</strong> next to uniDev and sign in.</li></ol>
        <details><summary>Add it by hand instead</summary><CopyField value={`{ "mcpServers": { "unidev": { "url": "${url}" } } }`} label="Cursor config for .cursor/mcp.json" /></details>
      </>
    ),
  },
  {
    id: "gemini", name: "Gemini CLI", where: "Google's terminal agent",
    steps: (url) => (
      <>
        <CopyField value={`gemini mcp add --transport http unidev ${url}`} label="Gemini CLI command" />
        <ol className="mk-howto"><li>Run it in your terminal, then in Gemini CLI type <code>/mcp auth unidev</code> and sign in.</li></ol>
      </>
    ),
  },
  {
    id: "copilot", name: "GitHub Copilot", where: "VS Code agent mode",
    steps: (url) => (
      <>
        <a className="mk-btn mk-btn-ink" href={vscodeLink(url)}><AgentIcon id="copilot" /> Add to VS Code</a>
        <ol className="mk-howto"><li>VS Code opens on uniDev: press <strong>Install</strong>, then sign in when it asks.</li></ol>
        <details><summary>Add it by hand instead</summary><CopyField value={`{ "servers": { "unidev": { "type": "http", "url": "${url}" } } }`} label="VS Code config for .vscode/mcp.json" /></details>
      </>
    ),
  },
];

export function AgentGuide({ url, example }: { url: string; example: string }) {
  const [active, setActive] = useState<AgentId>("claude");
  const agent = AGENTS.find((a) => a.id === active)!;
  const status = useAgentStatus();
  const connected = new Set(status?.agents.map((a) => a.agent).filter(Boolean));
  return (
    <>
      {status?.signedIn && <AgentStatus agents={status.agents} />}

      <section className="mk-box">
        <h2>Your uniDev connector address</h2>
        <p style={{ color: "var(--mk-ink-2)" }}>Your agent asks you to sign in to uniDev once and allow access. It sees only your own account: it reads the library and your apps, and creates or changes apps in your Studio (each change is a new version you can undo). It can&apos;t pay for anything or change your account.</p>
        <CopyField value={url} label="uniDev connector address" />
      </section>

      <section className="mk-box">
        <h2>Pick your agent</h2>
        <div className="mk-agents" role="tablist" aria-label="AI agents">
          {AGENTS.map((a) => (
            <button key={a.id} type="button" role="tab" id={`agent-${a.id}`} aria-selected={a.id === active} aria-controls="agent-panel" className="mk-agent" onClick={() => setActive(a.id)}>
              <AgentIcon id={a.id} />
              <b>{a.name}</b>
              <small>{connected.has(a.id) ? "Connected ✓" : a.where}</small>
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

type Status = { signedIn: boolean; agents: { agent: AgentId | null; client: string; connectedAt: string; lastUsed: string }[] };

/** The signed-in customer's connected agents. Checks again every 5 s while the page is open and none is connected yet. */
function useAgentStatus() {
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();
    const load = async () => {
      try {
        const r = await fetch("/api/agents/status", { cache: "no-store" });
        const d = (await r.json()) as Status;
        if (!live) return;
        setStatus(d);
        if (d.signedIn && d.agents.length === 0 && Date.now() - started < 10 * 60_000) timer = setTimeout(tick, 5000);
      } catch {}
    };
    const tick = () => (document.visibilityState === "visible" ? load() : (timer = setTimeout(tick, 5000)));
    load();
    return () => { live = false; clearTimeout(timer); };
  }, []);
  return status;
}

const NAMES: Record<AgentId, string> = { claude: "Claude", codex: "Codex", opencode: "OpenCode", cursor: "Cursor", gemini: "Gemini CLI", copilot: "GitHub Copilot" };

function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (m < 2) return "just now";
  if (m < 60) return `${m} minutes ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  const d = Math.round(h / 24);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}

function AgentStatus({ agents }: { agents: Status["agents"] }) {
  if (!agents.length)
    return (
      <section className="mk-box mk-agent-status" aria-live="polite">
        <h2>Connect your agent</h2>
        <p style={{ color: "var(--mk-ink-2)" }}><span className="mk-agent-wait" aria-hidden="true" /> Waiting for your agent… Pick it below and follow its one step. This updates by itself when it connects.</p>
      </section>
    );
  return (
    <section className="mk-box mk-agent-status" aria-live="polite">
      <h2>Your agent is connected</h2>
      <ul className="mk-agent-list">
        {agents.map((a) => (
          <li key={a.client}>
            {a.agent && <AgentIcon id={a.agent} />}
            <b>{a.agent ? NAMES[a.agent] : a.client}</b>
            <span>Connected ✓ · last used {ago(a.lastUsed)}</span>
          </li>
        ))}
      </ul>
      <p style={{ color: "var(--mk-ink-2)" }}>Now just ask it, in your own words: <strong>&ldquo;Design a meal-planning app with uniDev.&rdquo;</strong> It uses uniDev&apos;s Skills, knowledge and library, and the app appears in your Studio.</p>
    </section>
  );
}
