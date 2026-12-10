"use server";

import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { rpc } from "@/lib/library/core";
import { runGroup } from "@/lib/library/run";
import { checkUrl, safeGetJson, UnsafeUrlError } from "@/lib/library/safe-fetch";

const back = (kind: "ok" | "error", msg: string) => redirect(`/admin/library?${kind}=${encodeURIComponent(msg.slice(0, 300))}`);
const LICENSES = new Set(["MIT", "Apache-2.0", "BSD-3-Clause", "BSD-2-Clause", "ISC", "MPL-2.0", "CC0-1.0", "Unlicense"]);

/** Runs one source now (incremental, or full with force). */
export async function syncSource(form: FormData) {
  await requireAdmin("/admin/library");
  const id = String(form.get("id") ?? "");
  if (!/^[a-z0-9-]{2,60}$/.test(id)) back("error", "Unknown source.");
  let msg = "";
  try {
    const [r] = await runGroup(id, form.get("force") === "1");
    if (r?.counts && (r.counts.inserted || r.counts.updated || r.counts.removed)) revalidateTag("library", "max");
    msg = r?.status === "ok"
      ? `${id}: ${r.counts?.inserted ?? 0} new, ${r.counts?.updated ?? 0} updated, ${r.counts?.unchanged ?? 0} unchanged, ${r.counts?.removed ?? 0} removed.`
      : `${id}: ${r?.status ?? "failed"}. ${r?.error ?? r?.notes?.join(" ") ?? ""}`;
  } catch (e) {
    back("error", e instanceof Error ? e.message : String(e));
  }
  back("ok", msg);
}

export async function setSourceEnabled(form: FormData) {
  await requireAdmin("/admin/library");
  const id = String(form.get("id") ?? "");
  const enabled = form.get("enabled") === "1";
  await rpc("library_source_set_enabled", { p_id: id, p_enabled: enabled });
  back("ok", `${id} ${enabled ? "enabled" : "disabled"}. ${enabled ? "" : "Its items stay in the library; it is no longer synced."}`);
}

/**
 * Adds a shadcn-compatible registry by URL. The URL goes through the SSRF guard (https, public hostname, checked
 * again at connect time), and the index must parse as a registry before anything is saved.
 */
export async function addRegistry(form: FormData) {
  await requireAdmin("/admin/library");
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const index = String(form.get("index") ?? "").trim();
  const site = String(form.get("site") ?? "").trim();
  const license = String(form.get("license") ?? "");
  const framework = form.get("framework") === "vue" ? "vue" : "react";
  const author = String(form.get("author") ?? "").trim().slice(0, 80);
  if (!name) back("error", "Give the registry a name.");
  if (!LICENSES.has(license)) back("error", "Pick the registry's open-source license (check its repository first).");
  let id = "";
  try {
    const u = checkUrl(index);
    if (!/registry\.json$/.test(u.pathname)) throw new UnsafeUrlError("The index URL must end with registry.json.");
    checkUrl(site);
    const reg = await safeGetJson<{ items?: { name?: string; type?: string }[] }>(u.toString());
    const usable = (reg.items ?? []).filter((i) => typeof i.name === "string" && /registry:(ui|block|component)/.test(i.type ?? ""));
    if (!usable.length) throw new Error("No components or blocks found in this registry.json.");
    id = await rpc<string>("library_source_add_custom", { p: { slug: name, name, url: site, index: u.toString(), license, framework, author } });
  } catch (e) {
    back("error", e instanceof Error ? e.message.replace(/^.*?: (?=[A-Z])/, "") : String(e));
  }
  back("ok", `Added ${name} (${id}). Run "Sync now" on it to import its components.`);
}
