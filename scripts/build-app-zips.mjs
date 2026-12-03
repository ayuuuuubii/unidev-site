// Builds the downloadable ZIP for each mobile app design into ./private/zips.
// Each ZIP holds the app's screens (app/), the shared phone kit (kit/), a README and the license.
// Only files tracked by git are packed, so stray local images never end up in a customer's download.
// Usage: node scripts/build-app-zips.mjs   (needs git and the `tar` command, included with Windows 10+, macOS and Linux)

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "private", "zips");

// Must match the files listed in lib/catalog.ts and lib/delivery.ts
const APPS = [
  { dir: "bank", zip: "fennec-app.zip", name: "Fennec", kind: "banking app", about: "home, cards you can flip and freeze, send money with a slide to confirm, PIN reveal and spending by week and category" },
  { dir: "food", zip: "msnack-app.zip", name: "M Snack", kind: "food delivery app", about: "phone sign-in with a code, a menu with sizes and search, cart, checkout and a rider tracked on the map" },
  { dir: "flight", zip: "wayfare-app.zip", name: "Wayfare", kind: "flight booking app", about: "airport search, a date range calendar, results with sort and filter, a seat map and a boarding pass" },
  { dir: "kora", zip: "kora-app.zip", name: "Kora", kind: "AI assistant app", about: "a chat with streaming answers, a voice mode, an image studio, a prompt library, history and profile" },
  { dir: "stride", zip: "stride-app.zip", name: "Stride", kind: "fitness app", about: "activity rings, training plans, a guided workout player with timer and rest, progress charts and profile" },
  { dir: "vela", zip: "vela-app.zip", name: "Vela", kind: "fashion shop app", about: "a home edit, a shop with filters, product pages with colour swatches and sizes, a bag, checkout and order tracking" },
];

const readme = (a) => `# ${a.name}: ${a.kind} design by uniDev

Every screen of the ${a.name} ${a.kind}: ${a.about}. It is plain HTML, CSS and JavaScript, drawn for iOS and Android.

## Quick start

1. Unzip the folder.
2. Open \`app/index.html\` in your browser. On a computer it shows inside a phone frame; on a phone it fills the screen.
3. Add \`?os=android\` or \`?os=ios\` to the address to switch platform.

## What is inside

- \`app/index.html\`: every screen and sheet of the app.
- \`app/app.css\`: the app's styling. Colours, type and spacing are variables at the top.
- \`app/app.js\`: navigation between screens, sheets, gestures and sample data.
- \`kit/\`: the shared phone frame, icons and the animation library (GSAP) the screens use. Keep it next to \`app/\`.
- \`LICENSE.txt\`: what you may do with this design.

## Using it

- Build your real app from it: every screen, colour and spacing value is in the files, ready to copy into
  React Native, Flutter, SwiftUI or any web framework.
- Show it to your team or client: put the folder on any web host (for example drag it onto app.netlify.com/drop)
  and share the link to \`app/index.html\`.
- Hand it to your developer or an AI coding tool as the reference for the app.

## Support

Questions or a problem with your download? Write to unidev.contact.hello@gmail.com.
`;

const license = (a) => `uniDev app design license: ${a.name}

Copyright (c) uniDev. All rights reserved.

You have bought a license to use this app design. In plain terms:

YOU MAY
- Use this design to build your own app or product, and publish that app.
- Modify it freely: change the text, images, colours, code and structure.

YOU MAY NOT
- Resell, share, sublicense or publish the original design files, or a lightly modified copy, as a design, UI kit,
  template or product of your own.
- Give the files to people who have not bought a license.

The design is provided "as is", without warranty of any kind. Refunds follow the refund policy at
https://www.unidev.online/refunds.
`;

const tracked = (path) =>
  execFileSync("git", ["ls-files", path], { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean);

mkdirSync(out, { recursive: true });
const tar = process.platform === "win32" ? join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe") : "tar";

for (const a of APPS) {
  const folder = `${a.name.toLowerCase().replace(/\s+/g, "")}-app`;
  const base = join(tmpdir(), `unidev-app-${a.dir}-${Date.now()}`);
  const work = join(base, folder);
  for (const [src, dest] of [[`public/apps/${a.dir}`, "app"], ["public/apps/kit", "kit"]]) {
    for (const f of tracked(src)) {
      const target = join(work, dest, relative(src, f));
      mkdirSync(dirname(target), { recursive: true });
      cpSync(join(root, f), target);
    }
  }
  writeFileSync(join(work, "README.md"), readme(a));
  writeFileSync(join(work, "LICENSE.txt"), license(a));

  const zip = join(out, a.zip);
  rmSync(zip, { force: true });
  execFileSync(tar, ["-a", "-cf", zip, "-C", base, folder]);
  rmSync(base, { recursive: true });
  console.log(`built ${zip}`);
}
