// Copies uniDev's own intelligence into the site so the connector can serve it to customers' AI agents:
// the Skills and Knowledge Base from ../uni-dev-intelligence, and the React Native motion effects from ../mobile-effects.
// The bundle never goes in this repository (it is public): it is uploaded to the private Supabase table intel_bundle,
// which only the server's secret key can read. Run after changing any of them: npm run sync:intel
// (that reads .env.local for the Supabase address and secret key; nothing is printed). A local copy is written to
// .intel-cache.json (git-ignored) for checks.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, basename } from "node:path";

const SITE = process.cwd();
const INTEL = join(SITE, "..", "uni-dev-intelligence");
const EFFECTS = join(SITE, "..", "mobile-effects", "src", "effects");

function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: text.trim() };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([a-z_]+):\s*(.*)$/i);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith("[") && v.endsWith("]")) v = v.slice(1, -1).split(",").map((s) => s.trim().replace(/^"|"$/g, "")).filter(Boolean);
    else v = v.replace(/^"|"$/g, "");
    meta[kv[1]] = v;
  }
  return { meta, body: text.slice(m[0].length).trim() };
}

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const skills = [];
for (const e of await readdir(join(INTEL, "skills"), { withFileTypes: true })) {
  if (!e.isDirectory() || e.name.startsWith("_")) continue;
  const { meta, body } = frontmatter(await readFile(join(INTEL, "skills", e.name, "SKILL.md"), "utf8"));
  skills.push({ name: meta.name ?? e.name, description: meta.description ?? "", version: meta.version ?? "0.1.0", body });
}

const knowledge = [];
for (const file of await walk(join(INTEL, "knowledge-base"))) {
  const name = basename(file);
  if (!name.endsWith(".md") || name === "README.md" || name === "INDEX.md") continue;
  const { meta, body } = frontmatter(await readFile(file, "utf8"));
  if (!meta.id) continue;
  knowledge.push({
    id: meta.id, title: meta.title ?? meta.id, domain: meta.domain ?? "", platform: meta.platform ?? "cross",
    tasks: Array.isArray(meta.task_types) ? meta.task_types : [], kind: meta.kind ?? "", confidence: meta.confidence ?? "", body,
  });
}

// Effect slug -> source file (CardExpand.tsx -> card-expand), plus the shared motion helpers every effect imports.
const motion = {};
for (const name of await readdir(EFFECTS)) {
  if (!name.endsWith(".tsx") || name === "motion.tsx") continue;
  const slug = name.replace(/\.tsx$/, "").replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
  motion[slug] = { file: `src/effects/${name}`, code: await readFile(join(EFFECTS, name), "utf8") };
}
const motionShared = { file: "src/effects/motion.tsx", code: await readFile(join(EFFECTS, "motion.tsx"), "utf8") };

skills.sort((a, b) => a.name.localeCompare(b.name));
knowledge.sort((a, b) => a.id.localeCompare(b.id));
const bundle = { syncedAt: new Date().toISOString(), skills, knowledge, motion, motionShared };
await writeFile(join(SITE, ".intel-cache.json"), JSON.stringify(bundle) + "\n");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.log("Local copy written. To upload, run: npm run sync:intel (needs .env.local).");
  process.exit(0);
}
const res = await fetch(`${url}/rest/v1/intel_bundle?on_conflict=id`, {
  method: "POST",
  headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", prefer: "resolution=merge-duplicates,return=minimal" },
  body: JSON.stringify({ id: "current", data: bundle, updated_at: bundle.syncedAt }),
});
if (!res.ok) { console.error(`Upload failed: HTTP ${res.status}`); process.exit(1); }
console.log(`Uploaded: ${skills.length} skills, ${knowledge.length} knowledge records, ${Object.keys(motion).length} motion effects`);
