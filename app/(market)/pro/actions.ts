"use server";

import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { currentUser } from "@/lib/supabase/server";
import { polar, siteUrl } from "@/lib/polar";
import { isPro, proConfigured, proProductId, type ProPlan } from "@/lib/pro";

export type WaitState = { ok?: boolean; error?: string; email?: string; website?: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const field = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);

/** Normalises "mysite.com" to "https://mysite.com"; anything that is not a public http(s) address is dropped. */
function cleanSite(raw: string): string | null {
  if (!raw) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) return null;
    return u.toString().slice(0, 300);
  } catch {
    return null;
  }
}

/** Joins the uniDev Pro waitlist. A second sign-up with the same email updates the website and the interest. */
export async function joinWaitlist(_: WaitState, f: FormData): Promise<WaitState> {
  if (field(f, "company")) return { ok: true }; // honeypot: bots fill every field
  const email = field(f, "email").toLowerCase();
  const rawSite = field(f, "website", 300);
  const website = cleanSite(rawSite);
  if (!EMAIL.test(email)) return { error: "Enter a valid email address.", email, website: rawSite };
  if (rawSite && !website) return { error: "That website address doesn't look right.", email, website: rawSite };
  const plan = field(f, "plan", 10);
  const wantsApp = field(f, "webToApp") === "on" || Boolean(website);
  const row = {
    email,
    website,
    interest: wantsApp ? (field(f, "from") === "app" ? "web_to_app" : "both") : "pro",
    plan: plan === "yearly" || plan === "monthly" ? plan : null,
    source: field(f, "from", 80) || null,
  };
  const { error } = await supabaseAdmin().from("pro_waitlist").upsert(row, { onConflict: "email" });
  if (error) return { error: "We couldn't save that. Try again in a minute.", email, website: rawSite };
  return { ok: true, email };
}

/** Starts a Polar checkout for uniDev Pro. Signed-out visitors go to sign-in first and come back here. */
export async function startPro(f: FormData): Promise<void> {
  const plan: ProPlan = f.get("plan") === "monthly" ? "monthly" : "yearly";
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/pro?plan=${plan}#plans`)}`);
  if (await isPro(user.id)) redirect("/account?pro=active");
  const productId = proProductId(plan);
  if (!proConfigured() || !productId) redirect("/pro?soon=1#join");

  let url: string;
  try {
    const founding = plan === "yearly" ? process.env.POLAR_FOUNDING_DISCOUNT_ID : undefined;
    const checkout = await polar().checkouts.create({
      products: [productId],
      external_customer_id: user.id,
      customer_email: user.email,
      metadata: { user_id: user.id, plan },
      ...(founding ? { discount_id: founding } : {}),
      allow_discount_codes: !founding,
      success_url: `${siteUrl()}/account?pro=welcome&checkout_id={CHECKOUT_ID}`,
      return_url: `${siteUrl()}/pro`,
    });
    url = checkout.url;
  } catch (e) {
    console.error("Pro checkout failed", e);
    redirect("/pro?error=checkout#plans");
  }
  redirect(url);
}

/** Opens Polar's customer portal, where a Pro member changes their card, sees invoices or cancels. */
export async function openBilling(): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login?next=/account");
  let url: string;
  try {
    const session = await polar().customerSessions.create({ external_customer_id: user.id, return_url: `${siteUrl()}/account` });
    url = session.customer_portal_url;
  } catch (e) {
    console.error("Billing portal failed", e);
    redirect("/account?billing=error");
  }
  redirect(url);
}
