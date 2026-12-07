import { createHmac, timingSafeEqual } from "node:crypto";
import type { ZipName } from "@/lib/catalog";

/** Files a customer can download. The ZIPs live in ./private/zips (never in /public). */
export const ZIP_FILES = [
  "portfolio-template.zip",
  "agency-template.zip",
  "saas-template.zip",
  "fennec-app.zip",
  "msnack-app.zip",
  "wayfare-app.zip",
  "kora-app.zip",
  "stride-app.zip",
  "vela-app.zip",
] as const satisfies readonly ZipName[];
export type ZipFile = (typeof ZIP_FILES)[number];

export const isZipFile = (f: string): f is ZipFile => (ZIP_FILES as readonly string[]).includes(f);

const sign = (file: string, expires: number, secret: string) =>
  createHmac("sha256", secret).update(`${file}.${expires}`).digest("hex");

/** Builds a download URL that stops working after `days` days. */
export function signedDownloadUrl(site: string, file: ZipFile, secret: string, days = 14): string {
  const expires = Math.floor(Date.now() / 1000) + days * 86400;
  const q = new URLSearchParams({ f: file, e: String(expires), s: sign(file, expires, secret) });
  return `${site}/api/download?${q.toString()}`;
}

export function verifyDownload(file: string, expires: string | null, signature: string | null, secret: string): boolean {
  if (!isZipFile(file) || !expires || !signature || !/^\d+$/.test(expires)) return false;
  if (Number(expires) < Date.now() / 1000) return false;
  const expected = Buffer.from(sign(file, Number(expires), secret), "hex");
  const given = Buffer.from(signature, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export const FILE_LABEL: Record<ZipFile, string> = {
  "portfolio-template.zip": "Portfolio template",
  "agency-template.zip": "Agency template",
  "saas-template.zip": "SaaS launch template",
  "fennec-app.zip": "Fennec banking app design",
  "msnack-app.zip": "M Snack food delivery app design",
  "wayfare-app.zip": "Wayfare flight booking app design",
  "kora-app.zip": "Kora AI assistant app design",
  "stride-app.zip": "Stride fitness app design",
  "vela-app.zip": "Vela fashion shop app design",
};
