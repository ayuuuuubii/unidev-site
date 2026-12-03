import { Title } from "@/components/market/AccountBits";
import { CopyField } from "@/components/market/CopyField";
import { owned } from "@/lib/account";
import { mcpUrl } from "@/lib/mcp";

export const metadata = { title: "Connect Claude" };

/** How a customer connects their own Claude to the designs they bought, through the uniDev MCP server. */
export default async function ConnectClaude() {
  const items = (await owned()).filter((i) => i.status === "active" && i.product);
  const url = mcpUrl();
  const example = items[0]?.product?.title ?? "my app design";

  return (
    <>
      <Title title="Connect Claude" sub="Let your own Claude read the designs you bought, then adapt them to your brand, your content and your data." />

      <section className="mk-box">
        <h2>Your uniDev connector</h2>
        <p style={{ color: "var(--mk-ink-2)" }}>Add this address to Claude once. Claude asks you to sign in to uniDev and allow access, then it can see the {items.length === 1 ? "design" : `${items.length} designs`} you own. Read-only: it can&apos;t buy anything or change your account.</p>
        <CopyField value={url} label="uniDev MCP server address" />
      </section>

      <section className="mk-box">
        <h2>Claude on the web, desktop and mobile</h2>
        <ol className="mk-howto">
          <li>Open Claude, then <strong>Settings → Connectors</strong>.</li>
          <li>Press <strong>Add custom connector</strong>, name it <strong>uniDev</strong> and paste the address above.</li>
          <li>Press <strong>Connect</strong>, sign in with this uniDev account and press <strong>Allow access</strong>.</li>
          <li>In a chat, turn on the uniDev connector from the tools menu. It also works in the Claude mobile app once added.</li>
        </ol>
      </section>

      <section className="mk-box">
        <h2>Claude Code</h2>
        <p style={{ color: "var(--mk-ink-2)" }}>Run this in your terminal, then type <code>/mcp</code> in Claude Code and choose uniDev to sign in.</p>
        <CopyField value={`claude mcp add --transport http unidev ${url}`} label="Claude Code command" />
      </section>

      <section className="mk-box">
        <h2>Things to ask</h2>
        <ul className="mk-howto">
          <li>&ldquo;Show me the designs I own on uniDev.&rdquo;</li>
          <li>&ldquo;Take {example} and rebrand it for my bakery: our name, colours and menu are below.&rdquo;</li>
          <li>&ldquo;Read the home screen of {example} and fill it with the data from this spreadsheet.&rdquo;</li>
          <li>In Claude Code: &ldquo;Download {example} into this folder and connect it to my API.&rdquo;</li>
        </ul>
      </section>
    </>
  );
}
