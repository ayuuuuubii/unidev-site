// Captures real screenshots of each template (light + dark, phone + desktop) for the homepage.
// Needs the dev server running (npm run dev) and Microsoft Edge or Chrome installed.
// Usage: node scripts/shots.mjs [baseUrl]   → writes public/shots/<template>-<theme>-<size>.webp

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "shots");
const base = process.argv[2] || "http://localhost:3000";

const browsers = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
];
const browser = browsers.find((b) => existsSync(b));
if (!browser) throw new Error("No Edge or Chrome found");

const TEMPLATES = ["portfolio", "agency", "saas"];
const SIZES = {
  phone: { w: 390, h: 800, out: 520 },
  desktop: { w: 1440, h: 900, out: 1440 },
};

mkdirSync(out, { recursive: true });
const tmp = join(tmpdir(), `unidev-shots-${Date.now()}`);
mkdirSync(tmp, { recursive: true });

for (const t of TEMPLATES) {
  for (const theme of ["light", "dark"]) {
    for (const [size, s] of Object.entries(SIZES)) {
      const png = join(tmp, `${t}-${theme}-${size}.png`);
      execFileSync(browser, [
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--force-prefers-reduced-motion",
        "--force-device-scale-factor=2",
        `--window-size=${s.w},${s.h}`,
        "--virtual-time-budget=7000",
        `--user-data-dir=${join(tmp, "profile")}`,
        `--screenshot=${png}`,
        `${base}/demos/${t}/index.html?theme=${theme}&shot=1`,
      ], { stdio: "ignore", timeout: 60000 });
      const file = join(out, `${t}-${theme}-${size}.webp`);
      await sharp(png).resize({ width: s.out * 2 > 2000 ? 1600 : s.out * 2 }).webp({ quality: 80 }).toFile(file);
      console.log("saved", file);
    }
  }
}
rmSync(tmp, { recursive: true, force: true });
