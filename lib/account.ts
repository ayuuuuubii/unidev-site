import "server-only";
import { redirect } from "next/navigation";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import type { Format, Kind } from "@/lib/market";

/* Account data, always read as the signed-in customer (row level security keeps it to their own rows). */

export type Owned = {
  product_id: string; status: "active" | "revoked"; granted_at: string; order_id: string | null;
  product: { id: string; slug: string; title: string; cover: string; kind: Kind; version: string; updated_at: string; formats: Format[]; category_slug: string } | null;
};

export async function requireUser(next = "/account") {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function owned(): Promise<Owned[]> {
  const supabase = await supabaseServer();
  const { data } = await supabase
    .from("entitlements")
    .select("product_id,status,granted_at,order_id,product:products(id,slug,title,cover,kind,version,updated_at,formats,category_slug)")
    .order("granted_at", { ascending: false });
  return (data ?? []) as unknown as Owned[];
}

export type OrderRow = { id: string; number: number; status: string; total_cents: number; currency: string; created_at: string; paid_at: string | null; invoices: { id: string; number: string }[] | { id: string; number: string } | null; order_items: { title: string }[] };

export async function orders(): Promise<OrderRow[]> {
  const supabase = await supabaseServer();
  const { data } = await supabase
    .from("orders")
    .select("id,number,status,total_cents,currency,created_at,paid_at,invoices(id,number),order_items(title)")
    .neq("status", "pending")
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as OrderRow[];
}

export const invoiceOf = (o: OrderRow) => (Array.isArray(o.invoices) ? o.invoices[0] : o.invoices) ?? null;

export const STATUS_LABEL: Record<string, [string, "is-ok" | "is-wait" | "is-bad"]> = {
  paid: ["Paid", "is-ok"], free: ["Free", "is-ok"], pending: ["Awaiting payment", "is-wait"], failed: ["Failed", "is-bad"], refunded: ["Refunded", "is-bad"],
  open: ["Open", "is-wait"], in_progress: ["In progress", "is-wait"], resolved: ["Resolved", "is-ok"], active: ["Active", "is-ok"], revoked: ["Revoked", "is-bad"],
};
