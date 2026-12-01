// Rebuilds the template ZIPs and refreshes the "unidev" folder next to the site folder:
//   ../unidev/zips/            the ZIP files customers receive
//   ../unidev/appeal-text.md   the Paddle appeal text (from docs/appeal.md)
//   ../unidev/README.md        an index of what is inside, generated here
//   ./private/zips/            the copy the website serves through signed download links (commit it)
// Run it after adding or changing a template:  npm run sync   (or: node scripts/sync-unidev.mjs)

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "..", "unidev");

execFileSync(process.execPath, [join(root, "scripts", "build-zips.mjs")], { stdio: "inherit" });

mkdirSync(join(target, "zips"), { recursive: true });
for (const f of readdirSync(join(target, "zips"))) rmSync(join(target, "zips", f));
const zips = readdirSync(join(root, "release")).filter((f) => f.endsWith(".zip"));
for (const z of zips) cpSync(join(root, "release", z), join(target, "zips", z));

// The site serves downloads from private/zips (signed links only), so keep a copy there too.
mkdirSync(join(root, "private", "zips"), { recursive: true });
for (const f of readdirSync(join(root, "private", "zips"))) rmSync(join(root, "private", "zips", f));
for (const z of zips) cpSync(join(root, "release", z), join(root, "private", "zips", z));

if (existsSync(join(root, "docs", "appeal.md"))) cpSync(join(root, "docs", "appeal.md"), join(target, "appeal-text.md"));

const size = (f) => `${(statSync(join(target, "zips", f)).size / 1024).toFixed(1)} KB`;
const readme = `# uniDev folder

Everything you need in one place. Updated automatically by \`npm run sync\` in the site folder
(${root}).

## zips/  (the products you send to buyers)

${zips.map((z) => `- ${z} (${size(z)})`).join("\n")}

When someone buys, Paddle sends you an email notification. Send the matching ZIP to the buyer's email.
Bundles: send all the ZIPs above.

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
`;
writeFileSync(join(target, "README.md"), readme);
console.log(`\nunidev folder updated: ${target}`);
