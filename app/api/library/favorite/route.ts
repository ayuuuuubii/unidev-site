import { NextResponse } from "next/server";
import { currentUser } from "@/lib/supabase/server";
import { isFavorite, toggleFavorite } from "@/lib/library/data";

const KINDS = new Set(["resource", "icon", "font", "color"]);

/** Whether the signed-in user saved this item; anonymous visitors simply get false. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const kind = url.searchParams.get("kind") ?? "";
  const item = (url.searchParams.get("item") ?? "").trim().slice(0, 200);
  if (!KINDS.has(kind) || !item) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  const user = await currentUser();
  const headers = { "Cache-Control": "private, no-store" };
  if (!user) return NextResponse.json({ on: false }, { headers });
  try {
    return NextResponse.json({ on: await isFavorite(user.id, kind, item) }, { headers });
  } catch {
    return NextResponse.json({ on: false }, { headers });
  }
}

/** Toggles a saved library item for the signed-in user. The user id always comes from the verified session. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in to save items." }, { status: 401 });
  const body = await req.json().catch(() => null) as { kind?: string; item?: string } | null;
  const kind = body?.kind ?? "";
  const item = typeof body?.item === "string" ? body.item.trim().slice(0, 200) : "";
  if (!KINDS.has(kind) || !item) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  try {
    const on = await toggleFavorite(user.id, kind as "resource", item);
    return NextResponse.json({ on });
  } catch {
    return NextResponse.json({ error: "Could not save right now." }, { status: 500 });
  }
}
