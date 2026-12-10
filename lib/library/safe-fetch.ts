import "server-only";
import { lookup as dnsLookup } from "node:dns";
import { request } from "node:https";
import { isIP } from "node:net";

/**
 * Fetches a URL an admin typed in, without letting it reach private networks (SSRF guard):
 * - https only, default port, no credentials in the URL, hostnames only (no raw IPs);
 * - the address is checked at connect time (in the socket's DNS lookup), so a hostname that re-resolves to an
 *   internal address between check and use (DNS rebinding) is still refused;
 * - redirects are followed by hand, at most 3, each re-checked; size and time are capped.
 */
export class UnsafeUrlError extends Error {}

function privateV4(ip: string) {
  const [a, b] = ip.split(".").map(Number) as [number, number];
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
}
export function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) return privateV4(ip);
  const v6 = ip.toLowerCase();
  const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return privateV4(mapped[1]!);
  return v6 === "::" || v6 === "::1" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe8") || v6.startsWith("fe9")
    || v6.startsWith("fea") || v6.startsWith("feb") || v6.startsWith("ff") || v6.startsWith("64:ff9b") || v6.startsWith("2001:db8");
}

export function checkUrl(raw: string): URL {
  let u: URL;
  try { u = new URL(raw); } catch { throw new UnsafeUrlError("Not a valid URL."); }
  if (u.protocol !== "https:") throw new UnsafeUrlError("Only https:// URLs are allowed.");
  if (u.username || u.password) throw new UnsafeUrlError("URLs with credentials are not allowed.");
  if (u.port && u.port !== "443") throw new UnsafeUrlError("Only the default https port is allowed.");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) throw new UnsafeUrlError("Use a hostname, not an IP address.");
  if (!host.includes(".") || /\.(local|localhost|internal|lan|home|corp)$/i.test(host) || host === "localhost") throw new UnsafeUrlError("Private hostnames are not allowed.");
  return u;
}

type LookupCb = (err: NodeJS.ErrnoException | null, address: string | { address: string; family: number }[], family?: number) => void;
function guardedLookup(hostname: string, options: { all?: boolean }, cb: LookupCb) {
  dnsLookup(hostname, { all: true }, (err, addrs) => {
    if (err) return cb(err, "");
    const bad = addrs.find((a) => isPrivateAddress(a.address));
    if (bad || !addrs.length) return cb(Object.assign(new Error(`Refused: ${hostname} resolves to a private address`), { code: "EUNSAFE" }), "");
    if (options.all) return cb(null, addrs);
    cb(null, addrs[0]!.address, addrs[0]!.family);
  });
}

function once(u: URL, maxBytes: number, timeoutMs: number): Promise<{ status: number; location?: string; body: string; type: string }> {
  return new Promise((resolve, reject) => {
    const req = request(u, { method: "GET", lookup: guardedLookup as never, timeout: timeoutMs, headers: { "user-agent": "uniDev-Library-Importer/1.0", accept: "application/json" } }, (res) => {
      const status = res.statusCode ?? 0;
      if (status >= 300 && status < 400) { res.resume(); return resolve({ status, location: res.headers.location, body: "", type: "" }); }
      let size = 0;
      const parts: Buffer[] = [];
      res.on("data", (c: Buffer) => {
        size += c.length;
        if (size > maxBytes) { req.destroy(new UnsafeUrlError(`Response larger than ${Math.round(maxBytes / 1e6)} MB.`)); return; }
        parts.push(c);
      });
      res.on("end", () => resolve({ status, body: Buffer.concat(parts).toString("utf8"), type: String(res.headers["content-type"] ?? "") }));
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new UnsafeUrlError("The server took too long to answer.")));
    req.on("error", (e: NodeJS.ErrnoException) => reject(e.code === "EUNSAFE" ? new UnsafeUrlError(e.message) : e));
    req.end();
  });
}

export async function safeGetJson<T>(raw: string, { maxBytes = 5_000_000, timeoutMs = 15_000 } = {}): Promise<T> {
  let u = checkUrl(raw);
  for (let hop = 0; hop <= 3; hop++) {
    const r = await once(u, maxBytes, timeoutMs);
    if (r.location) { u = checkUrl(new URL(r.location, u).toString()); continue; }
    if (r.status < 200 || r.status >= 300) throw new Error(`HTTP ${r.status} from ${u.host}`);
    try { return JSON.parse(r.body) as T; } catch { throw new Error(`${u.host} did not return JSON.`); }
  }
  throw new UnsafeUrlError("Too many redirects.");
}
