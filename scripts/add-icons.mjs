// Adds Lucide icons to the app demo kit (public/apps/kit/icons.js) from the installed lucide-react package.
// Usage: node scripts/add-icons.mjs mic image play ...
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";

const file = "public/apps/kit/icons.js";
const src = readFileSync(file, "utf8");
const head = src.slice(0, src.indexOf("window.ICONS="));
const icons = JSON.parse(src.slice(src.indexOf("window.ICONS=") + 13).trim().replace(/;$/, ""));
const esc = (v) => String(v).replace(/"/g, "&quot;");
const missing = [];
for (const name of process.argv.slice(2)) {
  if (icons[name]) continue;
  const p = `node_modules/lucide-react/dist/esm/icons/${name}.mjs`;
  if (!existsSync(p)) { missing.push(name); continue; }
  let mod = await import(pathToFileURL(p).href);
  if (!mod.__iconData) {
    // Alias files re-export another icon: follow them.
    const target = readFileSync(p, "utf8").match(/from '\.\/(.+?)\.mjs'/)?.[1];
    if (target) mod = await import(pathToFileURL(`node_modules/lucide-react/dist/esm/icons/${target}.mjs`).href);
  }
  const { __iconData } = mod;
  if (!__iconData) { missing.push(name); continue; }
  icons[name] = __iconData.node
    .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).filter(([k]) => k !== "key").map(([k, v]) => `${k}="${esc(v)}"`).join(" ")}/>`)
    .join("");
}
writeFileSync(file, head + "window.ICONS=" + JSON.stringify(icons) + ";\n");
console.log("icons:", Object.keys(icons).length, missing.length ? "missing: " + missing.join(" ") : "");
