// Captures the product preview images in public/previews/<slug>/ from the live demos in public/.
// Mobile apps: four screens each at phone size, 3x (1170px wide) so they stay sharp in the 3D stage and on Retina (cover + 3 gallery shots). Web templates and dashboards: desktop and
// phone views. Run after changing a demo:  node scripts/capture-previews.mjs [slug ...]
// Needs playwright-core (dev dependency) and a Chromium installed by Playwright.

import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const pub = join(root, "public");

const MOBILE = {
  "vela-fashion-shop-app": { dir: "vela", screens: ["home", "shop", "bag", "track"] },
  "kora-ai-assistant-app": { dir: "kora", screens: ["home", "explore", "voice", "image"] },
  "stride-fitness-app": { dir: "stride", screens: ["today", "plans", "player", "progress"] },
  "fennec-banking-app": { dir: "bank", screens: ["home", "cards", "send", "activity"] },
  "m-snack-food-delivery-app": { dir: "food", screens: ["home", "menu", "track", "orders"] },
  "wayfare-flight-booking-app": { dir: "flight", screens: ["search", "results", "pass", "profile"] },
};

// Web products: cover = desktop top, 1 = desktop further down, 2 = desktop further down, 3 = phone.
const WEB = {
  "maison-furniture-store": "/demos/maison/",
  "lumen-skincare-shop": "/demos/lumen/",
  "signal-analytics-dashboard": { url: "/demos/signal/", views: ["#overview", "#funnels", "#users"] },
  "ledger-finance-dashboard": { url: "/demos/ledger/", views: ["#overview", "#invoices", "#reports"] },
  "launch-free-landing-page": "/demos/launch/",
  "mini-admin-free-dashboard": "/demos/mini-admin/",
};

const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2" };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path.endsWith("/")) path += "index.html";
  const file = normalize(join(pub, path));
  if (!file.startsWith(pub)) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;

const only = process.argv.slice(2);
const want = (slug) => only.length === 0 || only.includes(slug);
const save = async (png, slug, name, width) => {
  await mkdir(join(pub, "previews", slug), { recursive: true });
  await sharp(png).resize({ width, withoutEnlargement: true }).webp({ quality: 86 }).toFile(join(pub, "previews", slug, `${name}.webp`));
};

const browser = await chromium.launch();
try {
  for (const [slug, app] of Object.entries(MOBILE)) {
    if (!want(slug)) continue;
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, reducedMotion: "reduce" });
    await page.goto(`${base}/apps/${app.dir}/index.html?embed=1&start=home`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    for (const [i, screen] of app.screens.entries()) {
      await page.evaluate((s) => window.App && window.App.go(s, undefined, { replace: true }), screen);
      await page.waitForTimeout(1300);
      await save(await page.screenshot(), slug, i === 0 ? "cover" : String(i), 1170);
    }
    await page.close();
    console.log(`captured ${slug}`);
  }

  for (const [slug, entry] of Object.entries(WEB)) {
    if (!want(slug)) continue;
    // ?shot=1 hides the live-demo banner. Dashboards are shot view by view, pages section by section.
    const { url, views } = typeof entry === "string" ? { url: entry, views: null } : entry;
    const desk = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
    const res = await desk.goto(base + url + "?shot=1" + (views ? views[0] : ""), { waitUntil: "networkidle" });
    if (!res || !res.ok()) { console.log(`skipped ${slug} (no demo yet)`); await desk.close(); continue; }
    await desk.waitForTimeout(1200);
    await save(await desk.screenshot(), slug, "cover", 2400);
    if (views) {
      for (const [i, v] of views.slice(1).entries()) {
        await desk.goto(base + url + "?shot=1" + v, { waitUntil: "networkidle" });
        await desk.waitForTimeout(1200);
        await save(await desk.screenshot(), slug, String(i + 1), 2400);
      }
    } else {
      const h = await desk.evaluate(() => document.documentElement.scrollHeight);
      for (const [i, f] of [0.33, 0.62].entries()) {
        await desk.evaluate((y) => window.scrollTo(0, y), Math.max(0, Math.round(h * f) - 200));
        await desk.waitForTimeout(900);
        await save(await desk.screenshot(), slug, String(i + 1), 2400);
      }
    }
    await desk.close();
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
    await phone.goto(base + url + "?shot=1", { waitUntil: "networkidle" });
    await phone.waitForTimeout(1200);
    await save(await phone.screenshot(), slug, "3", 780);
    await phone.close();
    console.log(`captured ${slug}`);
  }
} finally {
  await browser.close();
  server.close();
}
