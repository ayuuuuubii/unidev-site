import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Verifies a Paddle-Signature header ("ts=<unix>;h1=<hex>[;h1=<hex>]") against the raw request body.
 * Accepts any of the given secrets (sandbox and live use different ones), returns the one that matched (or null),
 * and rejects stale timestamps.
 */
export function verifyPaddleSignature(rawBody: string, header: string | null, secrets: string[], toleranceSeconds = 300): string | null {
  if (!header || secrets.length === 0) return null;
  const parts = header.split(";").map((p) => p.trim());
  const ts = parts.find((p) => p.startsWith("ts="))?.slice(3);
  const signatures = parts.filter((p) => p.startsWith("h1=")).map((p) => p.slice(3));
  if (!ts || signatures.length === 0) return null;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > toleranceSeconds) return null;

  const signed = `${ts}:${rawBody}`;
  for (const secret of secrets) {
    const expected = createHmac("sha256", secret).update(signed).digest();
    for (const sig of signatures) {
      const given = Buffer.from(sig, "hex");
      if (given.length === expected.length && timingSafeEqual(given, expected)) return secret;
    }
  }
  return null;
}

/* ───────── IP allowlist, read from Paddle's own endpoints (never hard-coded) ───────── */

const SOURCES = ["https://api.paddle.com/ips", "https://sandbox-api.paddle.com/ips"];
let cache: { at: number; cidrs: string[] } | null = null;

async function loadCidrs(): Promise<string[] | null> {
  if (cache && Date.now() - cache.at < 60 * 60 * 1000) return cache.cidrs;
  try {
    const lists = await Promise.all(
      SOURCES.map(async (url) => {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error(`${url} ${res.status}`);
        const json = (await res.json()) as { data?: { ipv4_cidrs?: string[] } };
        return json.data?.ipv4_cidrs ?? [];
      }),
    );
    const cidrs = lists.flat();
    if (cidrs.length === 0) return null;
    cache = { at: Date.now(), cidrs };
    return cidrs;
  } catch (err) {
    console.warn("[paddle-webhook] couldn't load Paddle IP list", err);
    return cache?.cidrs ?? null;
  }
}

const ipToInt = (ip: string) => ip.split(".").reduce((n, o) => (n << 8) + Number(o), 0) >>> 0;

function inCidr(ip: string, cidr: string): boolean {
  const [base, bitsRaw] = cidr.split("/");
  const bits = bitsRaw === undefined ? 32 : Number(bitsRaw);
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(ip) || !/^\d+\.\d+\.\d+\.\d+$/.test(base)) return false;
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ipToInt(ip) & mask) === (ipToInt(base) & mask);
}

/**
 * Returns "allowed", "denied", or "unknown" (the list couldn't be loaded). Callers should still
 * rely on the signature check, which is the primary control.
 */
export async function checkPaddleIp(ip: string | null): Promise<"allowed" | "denied" | "unknown"> {
  const cidrs = await loadCidrs();
  if (!cidrs) return "unknown";
  if (!ip) return "denied";
  return cidrs.some((c) => inCidr(ip, c)) ? "allowed" : "denied";
}
