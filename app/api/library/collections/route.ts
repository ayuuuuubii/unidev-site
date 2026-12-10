import { NextResponse } from "next/server";
import { currentUser } from "@/lib/supabase/server";
import { collectionDelete, collectionSave, collectionToggle, collectionsOf, itemCollections } from "@/lib/library/data";

const KINDS = new Set(["resource", "icon", "font", "color"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Collections of the signed-in user. One POST endpoint with an action, so the client stays small:
 * list | for (collections holding an item) | save (create or rename) | delete | toggle (add/remove an item).
 */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in to use collections." }, { status: 401 });
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const str = (k: string, max = 200) => (typeof b?.[k] === "string" ? (b[k] as string).trim().slice(0, max) : "");
  const id = str("id");
  if (id && !UUID.test(id)) return NextResponse.json({ error: "Bad collection." }, { status: 400 });
  const kind = str("kind");
  const item = str("item");
  try {
    switch (b?.action) {
      case "list": return NextResponse.json({ collections: await collectionsOf(user.id) });
      case "for":
        if (!KINDS.has(kind) || !item) break;
        return NextResponse.json({ collections: await itemCollections(user.id, kind, item) });
      case "save": {
        const name = str("name", 80);
        if (!name) return NextResponse.json({ error: "Give the collection a name." }, { status: 400 });
        return NextResponse.json({ id: await collectionSave(user.id, id || null, name, str("description", 300) || null) });
      }
      case "delete":
        if (!id) break;
        return NextResponse.json({ ok: await collectionDelete(user.id, id) });
      case "toggle":
        if (!id || !KINDS.has(kind) || !item) break;
        return NextResponse.json({ on: await collectionToggle(user.id, id, kind, item) });
    }
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    const known = /limit|not found|required|up to/i.test(msg);
    return NextResponse.json({ error: known ? msg.replace(/^.*?: /, "") : "Could not update collections right now." }, { status: known ? 400 : 500 });
  }
}
