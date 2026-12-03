import { Title } from "@/components/market/AccountBits";
import { ClaudeGuide } from "@/components/market/ClaudeGuide";
import { owned } from "@/lib/account";
import { mcpUrl } from "@/lib/mcp";

export const metadata = { title: "Connect Claude" };

/** How a customer connects their own Claude to the designs they bought, through the uniDev MCP server. */
export default async function ConnectClaude({ searchParams }: { searchParams: Promise<{ design?: string }> }) {
  const [all, { design }] = await Promise.all([owned(), searchParams]);
  const items = all.filter((i) => i.status === "active" && i.product);
  const picked = items.find((i) => i.product!.slug === design) ?? items[0];
  const example = picked?.product?.title ?? "my app design";

  return (
    <>
      <Title
        title="Connect Claude"
        sub={`Let your own Claude read the ${items.length === 1 ? "design" : `${items.length} designs`} you bought, then adapt them to your brand, your content and your data. It takes about a minute.`}
      />
      <ClaudeGuide url={mcpUrl()} example={example} />
    </>
  );
}
