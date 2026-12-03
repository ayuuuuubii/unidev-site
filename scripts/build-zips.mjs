// Builds the downloadable ZIP for each template into ./release (git-ignored).
// Each ZIP holds the template files, a README with setup steps and the license.
// The demo banner (any line marked <!--demo-->) is removed from the ZIP.
// Usage: node scripts/build-zips.mjs   (needs the `tar` command, included with Windows 10+, macOS and Linux)

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const demos = join(root, "public", "demos");
const out = join(root, "release");

const TEMPLATES = [
  { dir: "portfolio", name: "Portfolio", about: "a personal portfolio with an animated hero, a work index with hover previews, about, testimonials and a contact form",
    js: "light/dark theme switch, mobile menu, scroll animations and the contact form message", form: true },
  { dir: "agency", name: "Agency", about: "a studio website with an aurora hero, services, a case study carousel, process, numbers and an enquiry form",
    js: "light/dark theme switch, mobile menu, the case study carousel, scroll animations and the form message", form: true },
  { dir: "saas", name: "SaaS launch", about: "a product launch page with a live dashboard preview, features, tabs, a pricing toggle, FAQ and a waitlist form",
    js: "light/dark theme switch, mobile menu, tabs, the pricing toggle, scroll animations and the form message", form: true },
  { dir: "maison", name: "Maison furniture store", about: "a furniture and home store with shop-by-room, a filterable collection, a quick-view dialog with finishes and a bag drawer",
    js: "the product list (edit the PRODUCTS array to add your own), filters and sorting, the quick view, the bag saved in the browser, the free-delivery bar and the newsletter message", shop: true },
  { dir: "lumen", name: "Lumen skincare shop", about: "a skincare shop with a morning and evening routine builder, a skin-type filter, an ingredient explorer, FAQ and a bag with free samples",
    js: "the product list (edit the P array), the routine builder, filters, the ingredient explorer, the bag saved in the browser and the newsletter message", shop: true },
  { dir: "signal", name: "Signal analytics dashboard", about: "a product analytics admin with KPI cards, an interactive traffic chart, live visitors, a conversion funnel, a searchable users table and a settings form",
    js: "the sample data, date ranges, charts drawn as SVG, the live feed, the users table (search, sort, pages), settings validation and CSV export", dashboard: true },
  { dir: "ledger", name: "Ledger finance dashboard", about: "an invoicing and cash flow admin with an overview, invoices with an invoice builder, customers and a profit and loss report",
    js: "the sample invoices and customers, the cash flow chart, status filters, the invoice builder with tax totals and the report charts", dashboard: true },
  { dir: "launch", name: "Launch landing page", about: "a one-page launch site with a countdown, a waitlist form, an animated editor preview, features, a pricing toggle and FAQ",
    js: "the countdown, the waitlist form check, the typing preview, the focus timer and the pricing toggle", form: true, free: true },
  { dir: "mini-admin", name: "Mini Admin dashboard", about: "a small admin starter with a sidebar, stat cards, a weekly sales chart, top products, an orders table and dark mode",
    js: "the sample orders, the sales chart, search and status filter, the mark-as-shipped action, dark mode and the mobile menu", dashboard: true, free: true },
];

const readme = (t) => `# ${t.name} template by uniDev

This is ${t.about}. It is plain HTML, CSS and JavaScript: no build step, no dependencies, no external requests.

## Quick start

1. Unzip the folder.
2. Double-click \`index.html\` to open it in your browser.
3. Edit the text in \`index.html\` with any text editor.
4. Change colors and fonts in the \`:root\` block at the top of \`styles.css\`.

## Put it online

Upload the whole folder to any web host, for example Netlify (drag the folder onto app.netlify.com/drop), Vercel,
Cloudflare Pages, GitHub Pages, or shared hosting through FTP into \`public_html\`.

## What is inside

- \`index.html\`: the page. Replace the sample text, names and links with yours.
- \`styles.css\`: all styling. Colors and fonts are variables at the top. Animations turn off for visitors who ask
  their device for reduced motion.
- \`script.js\`: ${t.js}.
- \`LICENSE.txt\`: what you may do with this template.
${t.shop ? `
## Taking real orders

The bag works in the browser and the Checkout button shows a message. To sell for real, point the Checkout button at
your shop (Shopify Buy Button, Stripe Payment Links, Lemon Squeezy or your own backend) in \`script.js\`.
` : ""}${t.dashboard ? `
## Connecting real data

All numbers come from sample data near the top of \`script.js\`. Replace those arrays with a \`fetch()\` to your own API
and call the paint functions again with the result. The layout already handles empty tables and long lists.
` : ""}${t.form ? `
## The form

The form shows a message but does not send anything by itself. To receive sign-ups or messages, set the form's
\`action\` to a form service such as Formspree or Netlify Forms, and remove the \`e.preventDefault()\` line in \`script.js\`.
` : ""}
## Support

Questions or a problem with your download? Open a ticket from your account at https://www.unidev.online/account/support.
`;

const license = (t) => `uniDev license: ${t.name}

Copyright (c) uniDev. All rights reserved. Full terms: https://www.unidev.online/license

${t.free ? "This template is free. You still need to follow these terms." : "You bought a license to use this template."} In plain terms:

YOU MAY
- Use it in unlimited personal and commercial projects of your own.
- Use it in one project for one client per ${t.free ? "download" : "purchase"}${t.free ? "" : " (buy it again for each further client project)"}.
- Change, combine and restyle the code and design however you like.
- Sell the finished site you build with it, as long as it isn't offered as a template.

YOU MAY NOT
- Resell, share, give away or publish the original files, or a lightly changed copy, as a template, theme or code sample.
- Upload the files to a marketplace, a public repository or a design community.
- Claim the original design as your own work.

The template is provided "as is", without warranty of any kind.${t.free ? "" : " Refunds follow https://www.unidev.online/refunds."}
`;

if (existsSync(out)) rmSync(out, { recursive: true });
mkdirSync(out, { recursive: true });

for (const t of TEMPLATES) {
  const src = join(demos, t.dir);
  const work = join(tmpdir(), `unidev-zip-${t.dir}-${Date.now()}`, `${t.dir}-template`);
  mkdirSync(work, { recursive: true });
  for (const f of readdirSync(src)) cpSync(join(src, f), join(work, f), { recursive: true });

  // Remove the live-demo banner line from the HTML
  const htmlPath = join(work, "index.html");
  const html = readFileSync(htmlPath, "utf8")
    .split("\n")
    .filter((line) => !line.includes("<!--demo-->"))
    .join("\n");
  writeFileSync(htmlPath, html);

  writeFileSync(join(work, "README.md"), readme(t));
  writeFileSync(join(work, "LICENSE.txt"), license(t));

  const zip = join(out, `${t.dir}-template.zip`);
  // On Windows use the built-in bsdtar (it writes ZIP files); elsewhere the system tar is bsdtar-compatible.
  const tar = process.platform === "win32" ? join(process.env.SystemRoot || "C:\Windows", "System32", "tar.exe") : "tar";
  execFileSync(tar, ["-a", "-cf", zip, "-C", dirname(work), `${t.dir}-template`]);
  rmSync(dirname(work), { recursive: true });
  console.log(`built ${zip}`);
}
