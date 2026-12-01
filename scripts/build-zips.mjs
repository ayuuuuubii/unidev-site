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
  { dir: "portfolio", name: "Portfolio", about: "a personal portfolio with an animated hero, a work index with hover previews, about, testimonials and a contact form" },
  { dir: "agency", name: "Agency", about: "a studio website with an aurora hero, services, a case study carousel, process, numbers and an enquiry form" },
  { dir: "saas", name: "SaaS launch", about: "a product launch page with a live dashboard preview, features, tabs, a pricing toggle, FAQ and a waitlist form" },
];

const readme = (t) => `# ${t.name} website template by uniDev

This is ${t.about}. It is plain HTML, CSS and JavaScript: no build step, no dependencies.

## Quick start

1. Unzip the folder.
2. Double-click \`index.html\` to open it in your browser.
3. Edit the text in \`index.html\` with any text editor.
4. Change colors and fonts at the top of \`styles.css\` (look for the \`:root\` and \`[data-theme]\` blocks).

## Put it online

Upload the whole folder to any web host. For example:
- Netlify: drag the folder onto app.netlify.com/drop
- Vercel, Cloudflare Pages, GitHub Pages
- Any shared hosting: upload the files with FTP to the \`public_html\` folder

## What is inside

- \`index.html\`: the page. Replace the sample text, names and links with yours.
- \`styles.css\`: all styling. Colors and fonts are variables at the top.
- \`script.js\`: light/dark theme switch, mobile menu, scroll animations and form message. Animations turn off
  automatically for visitors who ask their device for reduced motion.

## Fonts

The template uses Inter when it is installed and falls back to the system font, so it loads instantly with no
external requests. To use a web font, add its \`<link>\` in \`index.html\` and put its name first in \`--font\` in \`styles.css\`.
- \`LICENSE.txt\`: what you may do with this template.

## The contact form

The form shows a message but does not send email by itself. To receive messages, set the form's \`action\` to a form service
such as Formspree or Netlify Forms, and remove the \`e.preventDefault()\` line in \`script.js\`.

## Support

Questions or a problem with your download? Write to unidev.contact.hello@gmail.com.
`;

const license = (t) => `uniDev template license: ${t.name}

Copyright (c) uniDev. All rights reserved.

You have bought a license to use this template. In plain terms:

YOU MAY
- Use this template for your own business, brand or projects, on as many of your own websites as you like.
- Modify it freely: change the text, images, colors, code and structure.
- If you bought the "bundle with client license", also use it in paid work for your clients, on as many client sites as you like.

YOU MAY NOT
- Resell, share, sublicense or publish the original template files, or a lightly modified copy, as a template, theme or
  product of your own.
- Give the files to people who have not bought a license.

The template is provided "as is", without warranty of any kind. Refunds follow the refund policy at
https://www.unidev.online/refunds.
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
