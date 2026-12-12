import { Title } from "@/components/market/AccountBits";
import { AgentGuide } from "@/components/market/AgentGuide";
import { owned } from "@/lib/account";
import { mcpUrl } from "@/lib/mcp";

export const metadata = { title: "Connect your AI agent" };

/** How a customer connects their own AI agent (Claude, Codex, OpenCode…) to their uniDev account, through the uniDev MCP server. */
export default async function ConnectClaude({ searchParams }: { searchParams: Promise<{ design?: string }> }) {
  const [all, { design }] = await Promise.all([owned(), searchParams]);
  const items = all.filter((i) => i.status === "active" && i.product);
  const picked = items.find((i) => i.product!.slug === design) ?? items[0];
  const example = picked?.product?.title ?? "my app design";

  return (
    <>
      <Title
        title="Connect your AI agent"
        sub="Let Claude, Codex, OpenCode or another agent read the designs in your uniDev account, then adapt them to your brand, your content and your data. It takes about a minute."
      />
      <AgentGuide url={mcpUrl()} example={example} />
    </>
  );
}
