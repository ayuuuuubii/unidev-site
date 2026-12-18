import "server-only";

/**
 * Website -> app: reads a customer's public website with Firecrawl (paid by uniDev, owner decision 2026-12-15) and
 * keeps what LOOP needs to design their app: the name, what they sell or do, the brand (colours, fonts, logo, corner
 * radius), real content (products, menu, services, prices) and their photos.
 */
export type SiteBrief = {
  url: string;
  host: string;
  name: string;
  description: string;
  colors: { primary?: string; accent?: string; background?: string; text?: string };
  dark: boolean;
  font?: string;
  radius?: number;
  logo?: string;
  /** Whether the logo's own colours are light (white logo) or dark, so the app can keep it visible. */
  logoTone?: "light" | "dark";
  images: string[];
  content: string;
  /** Firecrawl's read of the brand's personality (tone like "playful" or "minimalist", energy "low" or "high"). */
  personality?: { tone?: string; energy?: string; audience?: string };
  /** Corner radius of the website's main button in px (999 for pills): a strong hint of how soft or sharp the brand is. */
  buttonRadius?: number;
};

const HEX = /^#[0-9a-f]{6}$/i;
const hex = (v: unknown) => (typeof v === "string" && HEX.test(v.trim()) ? v.trim().toUpperCase() : undefined);
const brandHex = (v: unknown) => { const h = hex(v); return h && !NOT_BRAND.has(h) ? h : undefined; };
const str = (v: unknown, max = 300) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Turns what the customer typed into a public https address, or null (no IPs, no localhost, no odd ports). */
export function cleanUrl(raw: string): string | null {
  const s = raw.trim();
  if (!s || s.length > 300) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    const h = u.hostname.toLowerCase();
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || (u.port && u.port !== "443" && u.port !== "80")) return null;
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h) || h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return null;
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

/** The website in an idea: the first http(s) address in it, or the whole idea when it is only a domain. */
export function siteInIdea(idea: string): string | null {
  const full = idea.match(/https?:\/\/[^\s"'<>]+/i)?.[0];
  if (full) return cleanUrl(full.replace(/[),.;!?]+$/, ""));
  const t = idea.trim();
  if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(t) && t.length <= 120) return cleanUrl(t);
  return null;
}

const PHOTO = /\.(jpe?g|png|webp|avif)(\?|$)/i;
/** Image CDNs whose addresses often have no file extension. */
const IMAGE_CDN = /^https:\/\/([a-z0-9-]+\.)*(cdn\.sanity\.io|ctfassets\.net|cdn\.shopify\.com|imgix\.net|res\.cloudinary\.com|images\.squarespace-cdn\.com|static\.wixstatic\.com|images\.prismic\.io|cdn\.builder\.io|images\.unsplash\.com)\//i;
/** Colours that are framework or cookie-banner defaults, not a brand. */
const NOT_BRAND = new Set(["#2563EB", "#1863DC", "#3B82F6", "#007BFF", "#0D6EFD", "#1D4ED8", "#0070F3", "#4F46E5", "#6366F1"]);

/** Next.js and similar image proxies wrap the real picture address: use the picture itself. */
function unwrap(u: string): string {
  try {
    const x = new URL(u);
    const inner = x.searchParams.get("url");
    if (/\/_next\/image|\/_vercel\/image|\/cdn-cgi\/image/.test(x.pathname) && inner) return inner.startsWith("/") ? new URL(inner, x.origin).toString() : inner;
  } catch {}
  return u;
}
const NOT_PHOTO = /logo|icon|favicon|sprite|badge|flag|payment|visa|mastercard|paypal|avatar-default|placeholder|pixel|tracking|1x1/i;

/** Keeps the customer's real photos: https only, picture files, no logos, icons or tracking pixels. */
function photosOf(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    if (typeof raw !== "string") continue;
    const v = unwrap(raw);
    if (!v.startsWith("https://") || v.length > 600) continue;
    if (!(PHOTO.test(v) || IMAGE_CDN.test(v)) || NOT_PHOTO.test(v) || /["'()\\\s<>]/.test(v)) continue;
    const key = v.split("?")[0]!;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(v);
    if (out.length >= 24) break;
  }
  return out;
}

/** The page text without links, images and noise, cut to what a small model can read. */
function contentOf(md: unknown): string {
  if (typeof md !== "string") return "";
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/~~[^~\n]*~~/g, "") // struck-out old prices
    .replace(/[*_]{2,}/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 6000);
}

export class SiteError extends Error {}

/** Reads the website. Throws SiteError with a message for the customer when it can't. */
export async function readSite(url: string, fetcher: typeof fetch = fetch): Promise<SiteBrief> {
  const key = process.env.FIRECRAWL_API_KEY;
  if (!key) throw new SiteError("Website to app isn't switched on yet. Try again soon.");
  const res = await fetcher("https://api.firecrawl.dev/v2/scrape", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ url, formats: ["markdown", "branding", "images"], onlyMainContent: false, maxAge: 172_800_000, timeout: 45_000, proxy: "auto" }),
    signal: AbortSignal.timeout(55_000),
  }).catch(() => null);
  if (!res) throw new SiteError("We couldn't reach that website. Check the address and try again.");
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: Record<string, unknown> } | null;
  if (!res.ok || !body?.success || !body.data) {
    console.error("[site/read] firecrawl", res.status, JSON.stringify(body)?.slice(0, 300));
    // Our side (bad key, no credits, rate limit) is never the customer's website: say so, and keep the real cause in the log.
    if (res.status === 401 || res.status === 403) throw new SiteError("Website to app is paused on our side. We've been told and are fixing it. Please try again later.");
    if (res.status === 402 || res.status === 429) throw new SiteError("Website to app is busy right now. Try again in a few minutes.");
    throw new SiteError("We couldn't read that website. It may block automatic reading. Try your home page, or another website you own.");
  }
  // Firecrawl returns the page even when the site answers 403/404; a protected or missing page has nothing to design from.
  const code = Number((body.data.metadata as Record<string, unknown> | undefined)?.statusCode ?? 200);
  if (code === 404 || code === 410) throw new SiteError("We couldn't find that page. Check the address, or try the home page.");
  if (code >= 400) throw new SiteError("This website blocks automatic reading, so we can't design from it. Try your home page, or another website you own.");
  const brief = briefOf(body.data, url);
  if (brief.logo) brief.logoTone = (await logoToneOf(brief.logo)) ?? (brief.dark ? "light" : undefined);
  return brief;
}

const lum = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const NAMED: Record<string, number> = { white: 1, black: 0, currentcolor: 0 };

/** Light or dark from the colours an SVG paints with; null when it names none we can read. */
function svgTone(svg: string): "light" | "dark" | null {
  const found = [...svg.matchAll(/(?:fill|stroke|stop-color)\s*[:=]\s*["']?\s*(#[0-9a-f]{3,8}|rgb\([^)]+\)|[a-z]+)/gi)].map((m) => m[1]!.toLowerCase()).filter((c) => c !== "none" && c !== "transparent");
  const tones = found.map((c) => {
    if (c in NAMED) return NAMED[c]!;
    const h = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})/)?.[1];
    if (h) { const f = h.length === 3 ? h.split("").map((x) => x + x).join("") : h; return lum(parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)); }
    const rgb = c.match(/rgb\((\d+)\D+(\d+)\D+(\d+)/);
    return rgb ? lum(+rgb[1]!, +rgb[2]!, +rgb[3]!) : null;
  }).filter((v): v is number => v !== null);
  if (!tones.length) return /<path|<rect|<circle|<polygon|<text/i.test(svg) ? "dark" : null; // SVG paints black by default
  return tones.every((t) => t > 0.82) ? "light" : "dark";
}

/** Reads the logo's colours: SVG text directly, pictures through sharp when it is available. Never throws. */
export async function logoToneOf(logo: string): Promise<"light" | "dark" | null> {
  try {
    let bytes: Buffer;
    if (logo.startsWith("data:")) {
      const [head, data = ""] = logo.split(",", 2);
      bytes = /;base64/i.test(head!) ? Buffer.from(data, "base64") : Buffer.from(decodeURIComponent(data));
    } else {
      if (!cleanUrl(logo)) return null; // public https addresses only
      const res = await fetch(logo, { signal: AbortSignal.timeout(4000) });
      if (!res.ok || Number(res.headers.get("content-length") ?? 0) > 600_000) return null;
      bytes = Buffer.from(await res.arrayBuffer());
      if (bytes.length > 600_000) return null;
    }
    const head = bytes.subarray(0, 400).toString("utf8");
    if (/<svg/i.test(head) || /<svg/i.test(bytes.toString("utf8", 0, Math.min(bytes.length, 4000)))) return svgTone(bytes.toString("utf8"));
    const sharp = (await import("sharp")).default;
    const { data, info } = await sharp(bytes).ensureAlpha().resize(64, 64, { fit: "inside" }).raw().toBuffer({ resolveWithObject: true });
    let sum = 0, n = 0;
    for (let i = 0; i < data.length; i += info.channels) {
      if (data[i + 3]! < 128) continue;
      sum += lum(data[i]!, data[i + 1]!, data[i + 2]!); n++;
    }
    // A logo with no see-through pixels carries its own background, so it shows on anything.
    if (!n || n > (data.length / info.channels) * 0.97) return null;
    return sum / n > 0.8 ? "light" : "dark";
  } catch {
    return null;
  }
}

/** Turns Firecrawl's scrape data (markdown, branding, images, metadata) into the brief LOOP designs from. */
export function briefOf(d: Record<string, unknown>, url: string): SiteBrief {
  const meta = (d.metadata ?? {}) as Record<string, unknown>;
  const b = (d.branding ?? {}) as Record<string, unknown>;
  const colors = (b.colors ?? {}) as Record<string, unknown>;
  const typo = (b.typography ?? {}) as { fontFamilies?: Record<string, unknown> };
  const fonts = Array.isArray(b.fonts) ? (b.fonts as { family?: unknown }[]) : [];
  const imgs = (b.images ?? {}) as Record<string, unknown>;
  const logo = typeof imgs.logo === "string" && (imgs.logo.startsWith("https://") || imgs.logo.startsWith("data:image/")) && imgs.logo.length < 60_000 ? imgs.logo : undefined;
  const radius = parseFloat(String(((b.spacing ?? {}) as Record<string, unknown>).borderRadius ?? ""));
  const pers = (b.personality ?? {}) as Record<string, unknown>;
  const btnR = parseFloat(String((((b.components ?? {}) as Record<string, unknown>).buttonPrimary as Record<string, unknown> | undefined)?.borderRadius ?? ""));
  const host = new URL(url).hostname.replace(/^www\./, "");
  const title = str(meta.ogSiteName ?? meta["og:site_name"], 60) || str(meta.title, 80).split(/\s[|–—:-]\s/)[0]!.trim();
  const images = photosOf(d.images);
  const og = str(meta.ogImage ?? meta["og:image"], 600);
  if (og.startsWith("https://") && (PHOTO.test(og) || IMAGE_CDN.test(og)) && !/["'()\\\s<>]/.test(og) && !images.includes(og)) images.unshift(og);
  return {
    url,
    host,
    name: (title || host.split(".")[0]!).slice(0, 40),
    description: str(meta.description ?? meta.ogDescription, 300),
    colors: { primary: brandHex(colors.primary), accent: brandHex(colors.accent), background: hex(colors.background), text: hex(colors.textPrimary) },
    dark: b.colorScheme === "dark",
    font: str(typo.fontFamilies?.heading ?? typo.fontFamilies?.primary ?? fonts[0]?.family, 60) || undefined,
    radius: Number.isFinite(radius) ? Math.max(0, Math.min(28, radius)) : undefined,
    logo,
    images,
    content: contentOf(d.markdown),
    ...(str(pers.tone, 30) || str(pers.energy, 20) ? { personality: { tone: str(pers.tone, 30).toLowerCase() || undefined, energy: str(pers.energy, 20).toLowerCase() || undefined, audience: str(pers.targetAudience, 60) || undefined } } : {}),
    ...(Number.isFinite(btnR) ? { buttonRadius: Math.max(0, Math.min(999, btnR)) } : {}),
  };
}

/** How many websites a user may read per month. Pro: PRO_SITE_IMPORTS_PER_MONTH (default 30). */
export const SITE_IMPORTS_PER_MONTH = () => Math.max(1, Number(process.env.PRO_SITE_IMPORTS_PER_MONTH) || 30);
