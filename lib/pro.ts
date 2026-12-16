import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** uniDev Pro plans sold through Polar. The product ids come from the environment, never from the browser. */
export type ProPlan = "monthly" | "yearly";

export const proProductId = (plan: ProPlan) =>
  (plan === "yearly" ? process.env.POLAR_PRO_YEARLY_ID : process.env.POLAR_PRO_MONTHLY_ID) || null;

/** Which plan a Polar product id belongs to, or null when it is not a Pro product. */
export function planOfProduct(productId: string): ProPlan | null {
  if (productId && productId === process.env.POLAR_PRO_YEARLY_ID) return "yearly";
  if (productId && productId === process.env.POLAR_PRO_MONTHLY_ID) return "monthly";
  return null;
}

/** Subscriptions can be sold once Polar and both Pro products are set. */
export const proConfigured = () =>
  Boolean(process.env.POLAR_ACCESS_TOKEN && process.env.POLAR_PRO_MONTHLY_ID && process.env.POLAR_PRO_YEARLY_ID);

/** Whether the user has an active uniDev Pro subscription. */
export async function isPro(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin().rpc("is_pro", { p_user: userId });
  if (error) {
    console.error("is_pro failed", error.message);
    return false;
  }
  return data === true;
}
