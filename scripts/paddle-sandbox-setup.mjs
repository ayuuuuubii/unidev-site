// Creates uniDev's products and prices in the Paddle SANDBOX and writes the IDs to .env.local.
// Usage (PowerShell):
//   $env:PADDLE_SANDBOX_API_KEY = "pdl_sdbx_apikey_..."; node scripts/paddle-sandbox-setup.mjs
// Safe to run again: products already created (matched by custom_data.unidev_id) are reused.
// It refuses live keys and only ever calls sandbox-api.paddle.com.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const KEY = process.env.PADDLE_SANDBOX_API_KEY?.trim();
const API = "https://sandbox-api.paddle.com";
const ENV_PATH = join(dirname(fileURLToPath(import.meta.url)), "..", ".env.local");

if (!KEY) fail("Set PADDLE_SANDBOX_API_KEY first (Paddle sandbox > Developer tools > Authentication > API keys).");
if (!KEY.startsWith("pdl_sdbx_")) fail("That key isn't a sandbox key (sandbox keys start with pdl_sdbx_). Nothing was changed.");

// Must match lib/catalog.ts
const CATALOG = [
  { id: "tpl-store", env: "NEXT_PUBLIC_PADDLE_PRICE_TPL_STORE", name: "Store website template", cents: 7900, desc: "Online shop template delivered as a ZIP." },
  { id: "tpl-restaurant", env: "NEXT_PUBLIC_PADDLE_PRICE_TPL_RESTAURANT", name: "Restaurant website template", cents: 5900, desc: "Menu and ordering template delivered as a ZIP." },
  { id: "tpl-agency", env: "NEXT_PUBLIC_PADDLE_PRICE_TPL_AGENCY", name: "Agency website template", cents: 5900, desc: "Studio and agency template delivered as a ZIP." },
  { id: "tpl-saas", env: "NEXT_PUBLIC_PADDLE_PRICE_TPL_SAAS", name: "SaaS launch website template", cents: 6900, desc: "Launch page template delivered as a ZIP." },
  { id: "tpl-realestate", env: "NEXT_PUBLIC_PADDLE_PRICE_TPL_REALESTATE", name: "Real estate website template", cents: 7900, desc: "Property listings template delivered as a ZIP." },
  { id: "tpl-portfolio", env: "NEXT_PUBLIC_PADDLE_PRICE_TPL_PORTFOLIO", name: "Portfolio website template", cents: 3900, desc: "Portfolio template delivered as a ZIP." },
  { id: "plan-app", env: "NEXT_PUBLIC_PADDLE_PRICE_APP", name: "Web app", cents: 49000, desc: "Business web app set up with your brand and data." },
  { id: "plan-automation", env: "NEXT_PUBLIC_PADDLE_PRICE_AUTOMATION", name: "Automation system", cents: 29000, desc: "Up to 5 connected workflows with monitoring." },
  { id: "plan-app-client", env: "NEXT_PUBLIC_PADDLE_PRICE_APP_CLIENT", name: "Web app, client license", cents: 99000, desc: "Web app you can deliver to a paying client." },
  { id: "plan-automation-client", env: "NEXT_PUBLIC_PADDLE_PRICE_AUTOMATION_CLIENT", name: "Automation system, client license", cents: 59000, desc: "Automation system you can deliver to a paying client." },
];

async function paddle(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = json.error || {};
    throw new Error(`${method} ${path} → ${res.status} ${e.code || ""}: ${e.detail || res.statusText}`);
  }
  return json;
}

async function listAll(path) {
  const out = [];
  let url = path;
  while (url) {
    const page = await paddle("GET", url);
    out.push(...page.data);
    const next = page.meta?.pagination?.has_more ? page.meta.pagination.next : null;
    url = next ? next.replace(API, "") : null;
  }
  return out;
}

function fail(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

const env = {};

console.log("Checking existing sandbox products…");
const existing = await listAll("/products?include=prices&per_page=200&status=active");

for (const item of CATALOG) {
  let product = existing.find((p) => p.custom_data?.unidev_id === item.id);
  if (!product) {
    product = (
      await paddle("POST", "/products", {
        name: item.name,
        description: item.desc,
        tax_category: "standard",
        custom_data: { unidev_id: item.id },
      })
    ).data;
    product.prices = [];
    console.log(`  + product ${item.name} (${product.id})`);
  } else {
    console.log(`  = product ${item.name} (${product.id})`);
  }

  let price = (product.prices || []).find(
    (p) => p.status === "active" && !p.billing_cycle && p.unit_price.amount === String(item.cents) && p.unit_price.currency_code === "USD",
  );
  if (!price) {
    price = (
      await paddle("POST", "/prices", {
        product_id: product.id,
        description: `${item.name}, one-time`,
        unit_price: { amount: String(item.cents), currency_code: "USD" },
        quantity: { minimum: 1, maximum: 1 },
      })
    ).data;
    console.log(`    + price $${item.cents / 100} (${price.id})`);
  } else {
    console.log(`    = price $${item.cents / 100} (${price.id})`);
  }
  env[item.env] = price.id;
}

console.log("Creating a client-side token for the website…");
try {
  const token = (await paddle("POST", "/client-tokens", { name: "uniDev website (sandbox)" })).data;
  env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN = token.token;
  console.log("  + client token created");
} catch (err) {
  console.warn(`  ! Couldn't create a client token (${err.message}).`);
  console.warn("    Create one in Paddle sandbox > Developer tools > Authentication > Client-side tokens,");
  console.warn("    then paste it into NEXT_PUBLIC_PADDLE_CLIENT_TOKEN in .env.local.");
}
env.NEXT_PUBLIC_PADDLE_ENV = "sandbox";

// Merge into .env.local, keeping any other lines.
const lines = existsSync(ENV_PATH) ? readFileSync(ENV_PATH, "utf8").split(/\r?\n/) : [];
const seen = new Set();
const merged = lines.map((line) => {
  const k = line.split("=")[0]?.trim();
  if (k && k in env) {
    seen.add(k);
    return `${k}=${env[k]}`;
  }
  return line;
});
for (const [k, v] of Object.entries(env)) if (!seen.has(k)) merged.push(`${k}=${v}`);
writeFileSync(ENV_PATH, merged.filter((l, i, a) => !(l === "" && i === a.length - 1)).join("\n") + "\n");

console.log(`\n✔ Done. Wrote ${Object.keys(env).length} values to .env.local. Restart the dev server to load them.\n`);
