import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AUDITOR, DESIGNER, PlanSchema, SCREEN_RULES } from "./pipeline";
import { z } from "zod";

/**
 * Token counts for the studio. On the website (customer's API key) the provider counts them and we store the real
 * numbers. On the connector the customer's own agent pays: we estimate from what uniDev sends and what comes back.
 * Before a generation, the estimate uses the median of recent measured generations, or a formula from the real
 * prompt sizes until there are enough of them.
 */
export type Tokens = { input: number; output: number; source: "measured" | "estimated" };

/** About 3.6 characters per token for the HTML, CSS and English the studio sends and receives. */
export const tokensOf = (text: string) => Math.ceil(text.length / 3.6);

const PLAN_SCHEMA = JSON.stringify(z.toJSONSchema(PlanSchema));
const SCREEN_OUT = 3200; // one screen of about 11 KB of HTML
const KIT_IN = 6000; // library components and icons sent with each screen

/** What a 6-screen generation costs, from the prompt sizes: plan, 6 screens through the quality gate, 1 repair in 3. */
function formula(): { input: number; output: number } {
  const plan = tokensOf(DESIGNER + PLAN_SCHEMA) + 400;
  const screen = tokensOf(DESIGNER + SCREEN_RULES) + 1500 + KIT_IN;
  const audit = tokensOf(AUDITOR) + 1500 + SCREEN_OUT;
  const input = plan + 6 * (screen + audit) + 2 * screen;
  const output = 1800 + 6 * (SCREEN_OUT + 300) + 2 * SCREEN_OUT;
  return { input, output };
}

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };

/** Expected tokens for one new app, with a low-high range of ±30%. */
export async function estimateGeneration() {
  const { data } = await supabaseAdmin().from("studio_versions").select("tokens_in, tokens_out").eq("n", 1).eq("tokens_source", "measured").order("created_at", { ascending: false }).limit(20);
  const rows = (data ?? []).filter((r) => r.tokens_in && r.tokens_out) as { tokens_in: number; tokens_out: number }[];
  const base = rows.length >= 3 ? { input: median(rows.map((r) => r.tokens_in)), output: median(rows.map((r) => r.tokens_out)) } : formula();
  const total = base.input + base.output;
  return { ...base, total, low: Math.round(total * 0.7), high: Math.round(total * 1.3), basis: rows.length >= 3 ? `median of the last ${rows.length} generations` : "uniDev's prompt sizes" };
}

/** Expected tokens for one change: the app is read once, the changed screens are written again. */
export function estimateEdit(appChars: number, screensChanged = 1) {
  const input = tokensOf(DESIGNER + SCREEN_RULES) + Math.ceil(appChars / 3.6 / 6) * Math.max(1, screensChanged) + 1500;
  const output = screensChanged * (SCREEN_OUT + 300);
  return { input, output, total: input + output };
}

export const fmt = (n: number) => (n >= 10_000 ? `${Math.round(n / 1000)}k` : n.toLocaleString("en"));
