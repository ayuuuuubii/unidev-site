import { estimateGeneration } from "@/lib/studio/tokens";

/** GET /api/studio/estimate: expected tokens for one new app, shown before the customer generates. */
export async function GET() {
  const e = await estimateGeneration();
  return Response.json({ input: e.input, output: e.output, low: e.low, high: e.high, basis: e.basis }, { headers: { "cache-control": "public, max-age=300" } });
}
