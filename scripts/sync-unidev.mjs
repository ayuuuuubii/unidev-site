// Rebuilds the template ZIPs and refreshes the "unidev" folder next to the site folder:
//   ../unidev/zips/            the ZIP files customers receive
//   ../unidev/appeal-text.md   the Paddle appeal text (from docs/appeal.md)
//   ../unidev/README.md        an index of what is inside, generated here
//   ./private/zips/            the copy the website serves through signed download links (commit it)
// Run it after adding or changing a template or an app design:  npm run sync   (or: node scripts/sync-unidev.mjs)

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "..", "unidev");

execFileSync(process.execPath, [join(root, "scripts", "build-zips.mjs")], { stdio: "inherit" });

// The site serves downloads from private/zips (signed links only): the template ZIPs are copied there from
// release/, then the app ZIPs are rebuilt straight into it. Cleared first so a removed product leaves no file.
const priv = join(root, "private", "zips");
mkdirSync(priv, { recursive: true });
for (const f of readdirSync(priv)) rmSync(join(priv, f));
for (const z of readdirSync(join(root, "release")).filter((f) => f.endsWith(".zip"))) cpSync(join(root, "release", z), join(priv, z));
execFileSync(process.execPath, [join(root, "scripts", "build-app-zips.mjs")], { stdio: "inherit" });

// Every ZIP a buyer can receive, templates and app designs, goes to the unidev folder.
mkdirSync(join(target, "zips"), { recursive: true });
for (const f of readdirSync(join(target, "zips"))) rmSync(join(target, "zips", f));
const zips = readdirSync(priv).filter((f) => f.endsWith(".zip")).sort();
for (const z of zips) cpSync(join(priv, z), join(target, "zips", z));

if (existsSync(join(root, "docs", "appeal.md"))) cpSync(join(root, "docs", "appeal.md"), join(target, "appeal-text.md"));

const size = (f) => `${(statSync(join(target, "zips", f)).size / 1024).toFixed(1)} KB`;
const readme = `# uniDev folder

Everything you need in one place. Updated automatically by \`npm run sync\` in the site folder
(${root}).

## zips/  (the products you send to buyers: website templates and app designs)

${zips.map((z) => `- ${z} (${size(z)})`).join("\n")}

Checkout runs on Polar: each product there carries its ZIP as a file download, which the buyer gets right after
paying and in the receipt email. If you change a template or an app design, upload the new ZIP from here to that
product in Polar (Products, then the product's file download). The site keeps its own copy in private/zips for the
Paddle fallback; commit and push after a sync so that copy stays current.

## appeal-text.md

The text for the Paddle appeal form.

## Where things live

- Website code: ${root}
- Live site: https://www.unidev.online
- Template source (editable): ${join(root, "public", "demos")}
- GitHub: https://github.com/ayuuuuubii/unidev-site (private)

## Adding a new template

1. Create a folder in public/demos/<name>/ with index.html, styles.css and script.js.
2. Add it to the TEMPLATES list in scripts/build-zips.mjs and to lib/catalog.ts.
3. Run \`npm run sync\`. The new ZIP appears in zips/.

## Adding a new app design

1. Create public/apps/<name>/ (index.html, app.css, app.js) and commit it: only files tracked by git are packed.
2. Add it to APPS in scripts/build-app-zips.mjs and to lib/apps.ts, lib/catalog.ts and lib/delivery.ts.
3. Run \`npm run sync\`.
`;
writeFileSync(join(target, "README.md"), readme);
console.log(`\nunidev folder updated: ${target}`);
