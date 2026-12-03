import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * Product ZIPs live in ./private/zips, never in /public. A customer who owns a product gets a link that works for
 * ten minutes (HMAC-signed with DOWNLOAD_SECRET); the ownership check and the download log happen before that.
 */
const NAME = /^[a-z0-9][a-z0-9-]*\.zip$/;
export const isZipName = (f: string) => NAME.test(f);
const sig = (file: string, exp: number, secret: string) => createHmac("sha256", secret).update(`files:${file}.${exp}`).digest("hex");

export function signFile(file: string, minutes = 10) {
  const secret = process.env.DOWNLOAD_SECRET;
  if (!secret) throw new Error("DOWNLOAD_SECRET is not set");
  const e = Math.floor(Date.now() / 1000) + minutes * 60;
  return `/api/files/zip?${new URLSearchParams({ f: file, e: String(e), s: sig(file, e, secret) })}`;
}

export function verifyFile(file: string, e: string | null, s: string | null) {
  const secret = process.env.DOWNLOAD_SECRET;
  if (!secret || !isZipName(file) || !e || !s || !/^\d+$/.test(e) || Number(e) < Date.now() / 1000) return false;
  const want = Buffer.from(sig(file, Number(e), secret), "hex");
  const got = Buffer.from(s, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}
