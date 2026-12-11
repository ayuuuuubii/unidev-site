import "server-only";
import type { Credit, KitFont, LibraryInfo } from "@/lib/library/kit";
import type { Doc } from "./pipeline";

/*
 * Export of a studio app as a zip: one HTML file per screen, an index, the credits and the licence texts the
 * open-source parts require (MIT and ISC need their notice kept with copies; fonts are linked from Google Fonts,
 * so their OFL/Apache notice and link are enough). The zip is written by hand (stored, no compression): no
 * dependency, and HTML screens are small.
 */

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(b: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A zip archive (method 0, UTF-8 names) from text files. */
export function zip(files: { name: string; text: string }[]) {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const now = new Date();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = enc.encode(f.text);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true); local.setUint16(8, 0, true);
    local.setUint16(10, time, true); local.setUint16(12, date, true); local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true); local.setUint32(22, data.length, true); local.setUint16(26, name.length, true); local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), name, data);
    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true); cd.setUint16(8, 0x0800, true); cd.setUint16(10, 0, true);
    cd.setUint16(12, time, true); cd.setUint16(14, date, true); cd.setUint32(16, crc, true); cd.setUint32(20, data.length, true); cd.setUint32(24, data.length, true);
    cd.setUint16(28, name.length, true); cd.setUint16(30, 0, true); cd.setUint16(32, 0, true); cd.setUint16(34, 0, true); cd.setUint16(36, 0, true);
    cd.setUint32(38, 0, true); cd.setUint32(42, offset, true);
    central.push(new Uint8Array(cd.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const cdSize = central.reduce((a, b) => a + b.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0));
  let p = 0;
  for (const a of all) { out.set(a, p); p += a.length; }
  return out;
}

const MIT = (holder: string) => `MIT License

Copyright (c) ${holder}

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

const ISC = (holder: string) => `ISC License

Copyright (c) ${holder}

Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby
granted, provided that the above copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.`;

const ICON_HOLDERS: Record<string, string> = {
  Lucide: "for portions of Lucide, Lucide Contributors 2022; for portions of Feather, Cole Bemis 2013-2022",
  "Tabler Icons": "2020-2024 Paweł Kuna",
  Phosphor: "2023 Phosphor Icons",
  Heroicons: "Tailwind Labs, Inc.",
  "Bootstrap Icons": "2019-2024 The Bootstrap Authors",
};

function holderOf(c: Credit) {
  return c.author ? `${c.author} (via ${c.url})` : c.attribution;
}

/** The licence text for one credited component. */
function licenseText(c: Credit) {
  if (c.license === "MIT") return MIT(holderOf(c));
  if (c.license === "ISC") return ISC(holderOf(c));
  return `${c.license} License. ${c.attribution}\nFull text: https://spdx.org/licenses/${c.license}.html`;
}

export function creditsMarkdown(appName: string, lib: LibraryInfo | null | undefined, fonts: KitFont[]) {
  const lines = [`# Credits for ${appName}`, "", "Designed with uniDev Studio. These open-source resources from the uniDev library are used in the screens.", ""];
  if (lib?.credits.length) {
    lines.push("## Components", "");
    for (const c of lib.credits) lines.push(`- **${c.title}**${c.author ? ` by ${c.author}` : ""} (${c.license}). ${c.attribution} ${c.url}`);
    lines.push("");
  }
  if (lib?.icons) lines.push("## Icons", "", `- ${lib.icons.set} (${lib.icons.license}). ${lib.icons.url}`, "");
  if (fonts.length) {
    lines.push("## Fonts", "");
    for (const f of fonts) lines.push(`- ${f.family} (${f.license}). ${f.url}`);
    lines.push("");
  }
  if (!lib?.credits.length && !lib?.icons && !fonts.length) lines.push("No third-party library resources are used in this app.", "");
  if (lib?.design) lines.push("## Design system", "", `${lib.design.archetype} layout, ${lib.design.mood}; ${lib.design.shape} corners, ${lib.design.elevation} elevation, ${lib.design.density} density, ${lib.design.motion} motion.`, "");
  return lines.join("\n");
}

export function licensesText(lib: LibraryInfo | null | undefined, fonts: KitFont[]) {
  const blocks: string[] = ["THIRD-PARTY LICENCES", "====================", ""];
  for (const c of lib?.credits ?? []) blocks.push(`--- ${c.title}${c.author ? ` by ${c.author}` : ""} (${c.slug}) ---`, licenseText(c), "");
  if (lib?.icons) {
    const holder = ICON_HOLDERS[lib.icons.set] ?? lib.icons.set;
    blocks.push(`--- ${lib.icons.set} icons ---`, lib.icons.license === "ISC" ? ISC(holder) : MIT(holder), "");
  }
  for (const f of fonts) {
    blocks.push(`--- ${f.family} font ---`, f.license.startsWith("OFL")
      ? `Licensed under the SIL Open Font License, Version 1.1. The font is loaded from Google Fonts and not included in this archive.\nFull text: https://openfontlicense.org/open-font-license-official-text/  Font page: ${f.url}`
      : `Licensed under ${f.license}. Loaded from Google Fonts, not included in this archive. Font page: ${f.url}`, "");
  }
  if (blocks.length === 3) blocks.push("No third-party resources.");
  return blocks.join("\n");
}

/** The files of the export. */
export function exportFiles(doc: Doc, fonts: KitFont[]) {
  const name = doc.plan.appName || "app";
  const files = doc.screens.map((s, i) => ({ name: `screens/${String(i + 1).padStart(2, "0")}-${s.id}.html`, text: s.html }));
  const index = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)}</title>
<style>body{margin:0;padding:32px;font:15px/1.5 system-ui,sans-serif;background:#f4f6f5;color:#0f2a22}h1{margin:0 0 4px}p{margin:0 0 24px;color:#4a6358}.grid{display:flex;flex-wrap:wrap;gap:24px}figure{margin:0}iframe{width:390px;height:844px;border:0;border-radius:28px;background:#fff;box-shadow:0 20px 50px -24px rgba(0,0,0,.35)}figcaption{margin-top:8px;font-weight:600}a{color:inherit}</style></head>
<body><h1>${esc(name)}</h1><p>${esc(doc.plan.summary ?? "")} Designed with uniDev Studio. See <a href="CREDITS.md">CREDITS.md</a> and <a href="LICENSES.txt">LICENSES.txt</a>.</p><div class="grid">
${files.map((f, i) => `<figure><iframe src="${f.name}" title="${esc(doc.screens[i]!.title)}" sandbox></iframe><figcaption>${esc(doc.screens[i]!.title)}</figcaption></figure>`).join("\n")}
</div></body></html>`;
  return [
    { name: "index.html", text: index },
    ...files,
    { name: "CREDITS.md", text: creditsMarkdown(name, doc.library, fonts) },
    { name: "LICENSES.txt", text: licensesText(doc.library, fonts) },
    { name: "README.md", text: `# ${name}\n\n${doc.plan.summary ?? ""}\n\nOpen index.html to see every screen (390x844, iPhone size). Each screen is a self-contained HTML file in screens/.\nThird-party credits are in CREDITS.md and their licence texts in LICENSES.txt: keep both files with any copy of these screens.\n` },
  ];
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
