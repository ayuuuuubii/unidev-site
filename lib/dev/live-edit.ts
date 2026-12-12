import "server-only";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, extname, join, relative, resolve, sep } from "node:path";

/**
 * Dev-only backend for the Live edit panel (components/dev/LiveEdit.tsx).
 * It edits the project's own source files so a change made on the page is a real code change you can commit.
 * In production (and from any host other than localhost) it answers 404 and touches nothing.
 */

const ROOT = process.cwd();
const SOURCE_DIRS = ["app", "components", "lib"];
const SOURCE_EXT = new Set([".ts", ".tsx", ".md", ".json"]);
const CSS_ALL = join(ROOT, "app", "live-edit.css");
const CSS_PHONE = join(ROOT, "app", "live-edit-phone.css");
const PHONE_OPEN = "@media (max-width: 640px) {";
const UPLOADS = join(ROOT, "public", "uploads");
const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg"]);

const notFound = () => new Response("Not found", { status: 404 });
const json = (body: unknown, status = 200) => Response.json(body, { status });

function allowed(request: Request) {
  if (process.env.NODE_ENV !== "development") return false;
  const host = (request.headers.get("host") ?? "").split(":")[0];
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

/** Absolute path inside an allowed folder, or null. */
function safePath(rel: string, dirs = SOURCE_DIRS) {
  const abs = resolve(ROOT, rel);
  const inside = dirs.some((d) => abs.startsWith(join(ROOT, d) + sep));
  return inside ? abs : null;
}

async function sourceFiles(dir = ROOT, depth = 0): Promise<string[]> {
  const out: string[] = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    if (e.name.startsWith(".") || e.name === "node_modules") continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (depth === 0 && !SOURCE_DIRS.includes(e.name)) continue;
      if (dir.endsWith(`${sep}api`) && e.name === "dev-edit") continue;
      out.push(...(await sourceFiles(p, depth + 1)));
    } else if (depth > 0 && SOURCE_EXT.has(extname(e.name))) out.push(p);
  }
  return out;
}

/** Ways a piece of page text can be written in source: as is, or escaped inside a JS string. */
function variants(text: string) {
  const v = new Set([text, text.replace(/"/g, '\\"'), text.replace(/'/g, "\\'"), text.replace(/'/g, "&apos;"), text.replace(/"/g, "&quot;")]);
  return [...v];
}

type Hit = { file: string; count: number; written: string };

async function findText(text: string): Promise<Hit[]> {
  const hits: Hit[] = [];
  for (const f of await sourceFiles()) {
    const src = await readFile(f, "utf8");
    for (const w of variants(text)) {
      const count = src.split(w).length - 1;
      if (count) {
        hits.push({ file: relative(ROOT, f).split(sep).join("/"), count, written: w });
        break;
      }
    }
  }
  return hits;
}

/** Re-escape the new text the same way the old text was written in the file. */
function escapeLike(written: string, original: string, next: string) {
  if (written === original) return next;
  if (written.includes('\\"')) return next.replace(/"/g, '\\"');
  if (written.includes("\\'")) return next.replace(/'/g, "\\'");
  if (written.includes("&apos;")) return next.replace(/'/g, "&apos;");
  if (written.includes("&quot;")) return next.replace(/"/g, "&quot;");
  return next;
}

/* ---------- CSS overrides ---------- */

type Rules = Map<string, Map<string, string>>;

function parseRules(css: string): Rules {
  const rules: Rules = new Map();
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].replace(/\/\*[\s\S]*?\*\//g, "").trim();
    if (!sel || sel.startsWith("@")) continue;
    const decls = new Map<string, string>();
    for (const d of m[2].split(";")) {
      const i = d.indexOf(":");
      if (i > 0) decls.set(d.slice(0, i).trim(), d.slice(i + 1).replace("!important", "").trim());
    }
    rules.set(sel, decls);
  }
  return rules;
}

function printRules(rules: Rules, indent = "") {
  return [...rules]
    .filter(([, d]) => d.size)
    .map(([sel, d]) => `${indent}${sel} {\n${[...d].map(([k, v]) => `${indent}  ${k}: ${v} !important;`).join("\n")}\n${indent}}`)
    .join("\n\n");
}

const HEADER = "/* Written by the Live edit panel (dev only). Each rule overrides the page's own CSS. Safe to edit by hand. */\n";

async function readRules(phone: boolean) {
  let css = "";
  try {
    css = await readFile(phone ? CSS_PHONE : CSS_ALL, "utf8");
  } catch {}
  if (phone) css = css.replace(PHONE_OPEN, "").replace(/\}\s*$/, "");
  return parseRules(css);
}

async function writeRules(rules: Rules, phone: boolean) {
  const body = printRules(rules, phone ? "  " : "");
  const css = phone ? `${HEADER}${PHONE_OPEN}\n${body}\n}\n` : `${HEADER}${body}\n`;
  await writeFile(phone ? CSS_PHONE : CSS_ALL, css, "utf8");
}

const PROP = /^[a-z-]{2,40}$/;
const VALUE_BAD = /[{};<>]|url\(|expression|@import/i;

/* ---------- handler ---------- */

export async function POST(request: Request) {
  if (!allowed(request)) return notFound();
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") return json({ error: "Bad request" }, 400);

  switch (body.action) {
    // Which of the candidate texts (element, then its parents) is written once in the source?
    case "locate": {
      const candidates: string[] = Array.isArray(body.candidates) ? body.candidates.filter((c: unknown) => typeof c === "string" && c.trim().length > 1).slice(0, 6) : [];
      // The element's own text first, then its parents: the first text written exactly once wins.
      let ambiguous: { text: string; files: string[] } | null = null;
      for (const text of candidates) {
        const hits = await findText(text);
        const total = hits.reduce((n, h) => n + h.count, 0);
        if (total === 1) return json({ text, file: hits[0].file });
        if (total > 1 && !ambiguous) ambiguous = { text, files: hits.slice(0, 5).map((h) => `${h.file} (${h.count}×)`) };
      }
      return json(ambiguous ? { text: ambiguous.text, ambiguous: ambiguous.files } : { missing: true });
    }

    case "text": {
      const { old, next } = body;
      if (typeof old !== "string" || typeof next !== "string" || !old.trim() || next.length > 5000) return json({ error: "Bad text" }, 400);
      const hits = await findText(old);
      const total = hits.reduce((n, h) => n + h.count, 0);
      if (total !== 1) return json({ error: total ? "This text is written in more than one place." : "This text is not in the code (it may come from the database)." }, 409);
      const abs = safePath(hits[0].file);
      if (!abs) return json({ error: "File not editable." }, 403);
      const before = await readFile(abs, "utf8");
      await writeFile(abs, before.replace(hits[0].written, escapeLike(hits[0].written, old, next)), "utf8");
      return json({ ok: true, file: hits[0].file, before });
    }

    case "style": {
      const { selector, props, phone } = body;
      if (typeof selector !== "string" || !selector.trim() || /[{}<>]/.test(selector) || selector.length > 300) return json({ error: "Bad selector" }, 400);
      if (!props || typeof props !== "object") return json({ error: "Bad props" }, 400);
      let before = "";
      try {
        before = await readFile(phone ? CSS_PHONE : CSS_ALL, "utf8");
      } catch {}
      const rules = await readRules(!!phone);
      const decls = rules.get(selector) ?? new Map<string, string>();
      for (const [k, v] of Object.entries(props)) {
        if (!PROP.test(k)) continue;
        if (v === "" || v === null) decls.delete(k);
        else if (typeof v === "string" && !VALUE_BAD.test(v) && v.length < 200) decls.set(k, v.trim());
      }
      rules.set(selector, decls);
      await writeRules(rules, !!phone);
      return json({ ok: true, file: phone ? "app/live-edit-phone.css" : "app/live-edit.css", before });
    }

    case "rules": {
      const all = await readRules(false);
      const phone = await readRules(true);
      const plain = (r: Rules) => Object.fromEntries([...r].map(([s, d]) => [s, Object.fromEntries(d)]));
      return json({ all: plain(all), phone: plain(phone) });
    }

    // Save an uploaded image in public/uploads and swap the old path for it in the source.
    case "image": {
      const { oldSrc, name, data } = body;
      if (typeof oldSrc !== "string" || !oldSrc.startsWith("/") || typeof name !== "string" || typeof data !== "string") return json({ error: "Bad image" }, 400);
      const ext = extname(name).toLowerCase();
      if (!IMAGE_EXT.has(ext)) return json({ error: "Use a PNG, JPG, WebP, AVIF, GIF or SVG file." }, 400);
      const bytes = Buffer.from(data.replace(/^data:[^,]+,/, ""), "base64");
      if (bytes.length > 8 * 1024 * 1024) return json({ error: "Image is larger than 8 MB." }, 400);
      const hits = await findText(oldSrc);
      const total = hits.reduce((n, h) => n + h.count, 0);
      if (total !== 1) return json({ error: total ? "This image path is used in more than one place." : "This image path is not in the code." }, 409);
      const safeName = `${Date.now()}-${basename(name, ext).toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 40)}${ext}`;
      await mkdir(UPLOADS, { recursive: true });
      await writeFile(join(UPLOADS, safeName), bytes);
      const abs = safePath(hits[0].file);
      if (!abs) return json({ error: "File not editable." }, 403);
      const before = await readFile(abs, "utf8");
      await writeFile(abs, before.replace(oldSrc, `/uploads/${safeName}`), "utf8");
      return json({ ok: true, file: hits[0].file, src: `/uploads/${safeName}`, before });
    }

    // Where does this element live? Used for the "Ask AI" prompt.
    case "where": {
      const words: string[] = Array.isArray(body.words) ? body.words.filter((w: unknown) => typeof w === "string" && w.length > 2).slice(0, 6) : [];
      const files = new Set<string>();
      const all = [...(await sourceFiles()), join(ROOT, "app", "studio", "studio.css"), join(ROOT, "app", "globals.css"), join(ROOT, "app", "market.css")];
      for (const f of all) {
        let src = "";
        try {
          src = await readFile(f, "utf8");
        } catch {
          continue;
        }
        if (words.some((w) => src.includes(w))) files.add(relative(ROOT, f).split(sep).join("/"));
      }
      return json({ files: [...files].slice(0, 8) });
    }

    // Put a file back as it was before the last edit.
    case "restore": {
      const { file, before } = body;
      const abs = typeof file === "string" ? safePath(file) : null;
      if (!abs || typeof before !== "string") return json({ error: "Bad restore" }, 400);
      await writeFile(abs, before, "utf8");
      return json({ ok: true });
    }
  }
  return json({ error: "Unknown action" }, 400);
}
