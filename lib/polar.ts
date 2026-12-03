import "server-only";
import { createPolar } from "@polar-sh/sdk/2026-10";

/*
 * Polar is the merchant of record. Every cart becomes one Polar checkout for the hidden "uniDev order" product, at
 * the cart's total (worked out in the database from catalogue prices). Polar adds sales tax or VAT, takes the
 * payment and tells us through the signed webhook; nothing is marked paid from the browser.
 */

export const polarConfigured = () => Boolean(process.env.POLAR_ACCESS_TOKEN && process.env.POLAR_ORDER_PRODUCT_ID);

export function polar() {
  const accessToken = process.env.POLAR_ACCESS_TOKEN;
  if (!accessToken) throw new Error("POLAR_ACCESS_TOKEN is not set");
  return createPolar({ accessToken, environment: process.env.POLAR_SERVER === "sandbox" ? "sandbox" : "production" });
}

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.unidev.online").replace(/\/$/, "");
