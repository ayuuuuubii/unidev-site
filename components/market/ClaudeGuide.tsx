import { CopyField } from "@/components/market/CopyField";
import { ClaudeIcon } from "@/components/market/ClaudeIcon";

/**
 * The step-by-step guide for connecting Claude to uniDev. Shown on the public /claude page
 * and in the account (where the example uses one of the customer's own designs).
 */
export function ClaudeGuide({ url, example }: { url: string; example: string }) {
  return (
    <>
      <section className="mk-box">
        <h2>Your uniDev connector address</h2>
        <p style={{ color: "var(--mk-ink-2)" }}>You add this address to Claude once. Claude then asks you to sign in to uniDev and allow access. It only sees the designs you bought, and it can only read them: it can&apos;t buy anything or change your account.</p>
        <CopyField value={url} label="uniDev connector address" />
      </section>

      <section className="mk-box">
        <h2>In the Claude app (web, desktop or mobile)</h2>
        <ol className="mk-howto">
          <li>Copy the address above.</li>
          <li>Open <a className="mk-link" href="https://claude.ai/settings/connectors" target="_blank" rel="noreferrer"><ClaudeIcon className="mk-inline-logo" /> claude.ai → Settings → Connectors</a>.</li>
          <li>Press <strong>Add custom connector</strong>. Name it <strong>uniDev</strong> and paste the address.</li>
          <li>Press <strong>Connect</strong>. Sign in with your uniDev account and press <strong>Allow access</strong>.</li>
          <li>Start a new chat and ask: <em>&ldquo;Show me the designs I own on uniDev.&rdquo;</em> The connector also works in the Claude desktop and mobile apps once it&apos;s added.</li>
        </ol>
      </section>

      <section className="mk-box">
        <h2>In Claude Code</h2>
        <ol className="mk-howto">
          <li>Copy this command and run it in your terminal:</li>
        </ol>
        <CopyField value={`claude mcp add --transport http unidev ${url}`} label="Claude Code command" />
        <ol className="mk-howto" start={2}>
          <li>Start Claude Code, type <code>/mcp</code>, choose <strong>unidev</strong> and sign in.</li>
          <li>Ask it to download a design into your project folder and build on it.</li>
        </ol>
      </section>

      <section className="mk-box">
        <h2>Things you can ask</h2>
        <ul className="mk-howto">
          <li>&ldquo;Show me the designs I own on uniDev.&rdquo;</li>
          <li>&ldquo;Take {example} and rebrand it for my bakery. Here are our name, colours and menu.&rdquo;</li>
          <li>&ldquo;Read the home screen of {example} and fill it with the data from this spreadsheet.&rdquo;</li>
          <li>In Claude Code: &ldquo;Download {example} into this folder and connect it to my API.&rdquo;</li>
        </ul>
      </section>
    </>
  );
}
