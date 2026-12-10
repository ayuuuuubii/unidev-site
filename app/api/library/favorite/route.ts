import { NextResponse } from "next/server";
import { currentUser } from "@/lib/supabase/server";
import { toggleFavorite } from "@/lib/library/data";

const KINDS = new Set(["resource", "icon", "font", "color"]);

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
