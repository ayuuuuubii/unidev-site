"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { geminiJson, type Turn } from "@/lib/gemini";
import { CODE_DOC, upgradeDoc } from "@/components/home/load";
import { sanitizeDoc, TYPES, U_TYPES, withDefaults, type HomeDoc, type SectionType } from "@/components/home/doc";
import { publish } from "@/app/editor/actions";

/*
 * The Gemini assistant. Gemini only PROPOSES changes; nothing is saved until the admin presses Apply, and Apply
 * re-checks every change against the same rules as the forms (allowed fields, lengths, the admin's own session).
 * It can edit what the live site reads from the database: every text of the home page, and the products.
 */

/** The home sections of the redesigned home page. */
const HOME_SECTIONS: SectionType[] = U_TYPES;
const PRODUCT_FIELDS = ["title", "tagline", "description", "price", "status", "featured"] as const;
type ProductField = (typeof PRODUCT_FIELDS)[number];

export type Change =
  | { target: "home"; section: SectionType; field: string; label: string; from: string; to: string }
  | { target: "product"; productId: string; product: string; field: ProductField; label: string; from: string; to: string };
type Result<T> = { ok: true; data: T } | { ok: false; message: string };

type Product = { id: string; slug: string; title: string; tagline: string; description: string; price_cents: number; status: string; featured: boolean };

async function loadHome(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"]): Promise<HomeDoc> {
  const { data } = await supabase.from("site_docs").select("doc").eq("slug", "home").maybeSingle();
  const live = data ? sanitizeDoc(data.doc) : null;
  if (live && !live.sections.some((s) => s.type === "uhero")) return upgradeDoc(live);
  return live && Date.parse(live.updatedAt) > Date.parse(CODE_DOC.updatedAt) ? live : CODE_DOC;
}

async function loadProducts(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"]): Promise<Product[]> {
  const { data } = await supabase.from("products").select("id,slug,title,tagline,description,price_cents,status,featured").order("sort").limit(200);
  return (data ?? []) as Product[];
}

const productValue = (p: Product, f: ProductField) =>
  f === "price" ? (p.price_cents / 100).toFixed(2) : f === "featured" ? (p.featured ? "yes" : "no") : String(p[f] ?? "");

const LIMIT: Record<ProductField, number> = { title: 120, tagline: 200, description: 4000, price: 12, status: 10, featured: 3 };

/** Normalises one product value, or returns null when it breaks the rules. */
function cleanProductValue(f: ProductField, v: string): string | null {
  const s = v.trim().slice(0, LIMIT[f]);
  if (f === "price") { const n = Number(s.replace(",", ".").replace(/[^0-9.]/g, "")); return Number.isFinite(n) && n >= 0 && n < 100000 ? n.toFixed(2) : null; }
  if (f === "status") return s === "published" || s === "draft" ? s : null;
  if (f === "featured") return /^(yes|true|on)$/i.test(s) ? "yes" : /^(no|false|off)$/i.test(s) ? "no" : null;
  return s || null;
}

const SCHEMA = {
  type: "OBJECT",
  properties: {
    reply: { type: "STRING", description: "Short answer to the admin, in the language they wrote in." },
    changes: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          target: { type: "STRING", enum: ["home", "product"] },
          section: { type: "STRING", description: "For target home: the section type (uhero, ureveal, usentence, utools, ulogos, ushowcase, pricing, faq, ufooter)." },
          product: { type: "STRING", description: "For target product: the product's slug." },
          field: { type: "STRING" },
          value: { type: "STRING", description: "The complete new value." },
        },
        required: ["target", "field", "value"],
      },
    },
  },
  required: ["reply", "changes"],
};

/** Asks Gemini for a proposal. Returns its reply and the checked changes, each with the current value. */
export async function propose(history: Turn[]): Promise<Result<{ reply: string; changes: Change[] }>> {
  const { supabase } = await requireAdmin("/admin/assistant");
  const turns = history.slice(-12).map((t) => ({ role: t.role === "model" ? "model" as const : "user" as const, text: String(t.text).slice(0, 4000) }));
  if (!turns.length || turns[turns.length - 1].role !== "user") return { ok: false, message: "Write a request first." };

  const [home, products] = await Promise.all([loadHome(supabase), loadProducts(supabase)]);
  const sections = HOME_SECTIONS.map((type) => {
    const s = home.sections.find((x) => x.type === type && !x.hidden);
    if (!s) return null;
    const full = withDefaults(s);
    return { section: type, fields: TYPES[type].fields.filter((f) => f.kind !== "image").map((f) => ({ field: f.key, label: f.label, value: full.props[f.key] ?? "" })) };
  }).filter(Boolean);

  const system = [
    "You are the content assistant inside the uniDev Studio admin (www.unidev.online). You help the site owner change texts and products.",
    "You can only change what is listed in DATA below: the texts of the home page's sections (target home, section = its type) and products (target product).",
    "Home sections: uhero (headline in 3 short lines + an amber word, and the text under it), ureveal (story paragraph), usentence (the sideways sentence, one piece per line), utools (4 tools), ulogos, ushowcase (six apps), pricing, faq, ufooter.",
    "In story and sentence texts, [amber:words], [ink:words] or [line:words] make a sticker, and (cursor) (phone) (bolt) (heart) (star) (flower) on their own line are shapes. Keep that markup.",
    "Keep headline lines short (one to three words each): they are drawn letter by letter in a very large size.",
    "Product fields: title, tagline, description, price (US dollars, a number), status (published or draft), featured (yes or no).",
    "The header, the design, the colours, the animations and the other pages are in the code and cannot be changed here. If asked, say so plainly and suggest using Gemini or Claude on the unidev-website folder.",
    "Only propose changes the admin asked for. Each change holds the complete new value of one field. Keep the site's tone: plain, short, concrete, English unless asked otherwise.",
    "List fields (one item per line) keep one item per line. If the request is unclear, ask a short question and propose no changes.",
    "Answer the admin in the language they wrote in (Darija, French or English).",
    "",
    "DATA:",
    JSON.stringify({ home: sections, products: products.map((p) => ({ product: p.slug, title: p.title, tagline: p.tagline, description: p.description.slice(0, 600), price: productValue(p, "price"), status: p.status, featured: productValue(p, "featured") })) }),
  ].join("\n");

  let answer: { reply?: string; changes?: { target?: string; section?: string; product?: string; field?: string; value?: string }[] };
  try {
    answer = await geminiJson(system, turns, SCHEMA);
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Gemini could not be reached." };
  }

  const changes: Change[] = [];
  for (const c of answer.changes ?? []) {
    const value = String(c.value ?? "");
    if (c.target === "home" && HOME_SECTIONS.includes(c.section as SectionType)) {
      const type = c.section as SectionType;
      const def = TYPES[type].fields.find((f) => f.key === c.field && f.kind !== "image");
      const s = home.sections.find((x) => x.type === type && !x.hidden);
      if (!def || !s) continue;
      const from = withDefaults(s).props[def.key] ?? "";
      const to = value.slice(0, def.kind === "long" || def.kind === "list" ? 2000 : 300);
      if (to !== from) changes.push({ target: "home", section: type, field: def.key, label: `${TYPES[type].label} · ${def.label}`, from, to });
    } else if (c.target === "product" && PRODUCT_FIELDS.includes(c.field as ProductField)) {
      const p = products.find((x) => x.slug === c.product);
      const f = c.field as ProductField;
      const to = p && cleanProductValue(f, value);
      if (!p || to == null) continue;
      const from = productValue(p, f);
      if (to !== from) changes.push({ target: "product", productId: p.id, product: p.title, field: f, label: `${p.title} · ${f}`, from, to });
    }
  }
  return { ok: true, data: { reply: String(answer.reply ?? "").slice(0, 4000) || "Here is my proposal.", changes: changes.slice(0, 30) } };
}

/** Applies the changes the admin accepted. Home changes publish a new version of the home page (undoable in the editor). */
export async function apply(changes: Change[], note: string): Promise<Result<string>> {
  const { supabase } = await requireAdmin("/admin/assistant");
  const list = (Array.isArray(changes) ? changes : []).slice(0, 30);

  const homeChanges = list.filter((c): c is Extract<Change, { target: "home" }> => c?.target === "home");
  if (homeChanges.length) {
    const doc = structuredClone(await loadHome(supabase));
    for (const c of homeChanges) {
      if (!HOME_SECTIONS.includes(c.section)) continue;
      const def = TYPES[c.section].fields.find((f) => f.key === c.field && f.kind !== "image");
      const s = doc.sections.find((x) => x.type === c.section && !x.hidden);
      if (!def || !s) continue;
      s.props = { ...withDefaults(s).props, [def.key]: String(c.to).slice(0, def.kind === "long" || def.kind === "list" ? 2000 : 300) };
    }
    const res = await publish(doc, `Gemini: ${note}`.slice(0, 140));
    if (!res.ok) return { ok: false, message: res.message };
  }

  const byProduct = new Map<string, Record<string, unknown>>();
  for (const c of list) {
    if (c?.target !== "product" || !PRODUCT_FIELDS.includes(c.field) || typeof c.productId !== "string") continue;
    const v = cleanProductValue(c.field, String(c.to));
    if (v == null) continue;
    const row = byProduct.get(c.productId) ?? {};
    if (c.field === "price") { row.price_cents = Math.round(Number(v) * 100); row.is_free = Number(v) === 0; }
    else if (c.field === "featured") row.featured = v === "yes";
    else row[c.field] = v;
    byProduct.set(c.productId, row);
  }
  for (const [id, row] of byProduct) {
    const { error } = await supabase.from("products").update({ ...row, updated_at: new Date().toISOString().slice(0, 10) }).eq("id", id);
    if (error) return { ok: false, message: `Could not update a product: ${error.message}` };
  }
  if (byProduct.size) updateTag("catalog");

  const n = homeChanges.length + [...byProduct.values()].length;
  return n ? { ok: true, data: "Saved. The site shows the changes within a minute." } : { ok: false, message: "Nothing to save." };
}
