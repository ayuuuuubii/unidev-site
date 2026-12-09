import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { sanitizeDoc } from "@/components/home/doc";

/**
 * Dev-only: the live editor's "Write to code" button. Saves the page document into components/home/home-doc.json,
 * so the change is a real code change you commit. It is dated now, so once deployed it wins over an older published
 * document. In production (and from any host other than localhost) it answers 404 and touches nothing.
 */
const FILE = join(process.cwd(), "components", "home", "home-doc.json");

export async function POST(request: Request) {
  const host = (request.headers.get("host") ?? "").split(":")[0];
  if (process.env.NODE_ENV !== "development" || !["localhost", "127.0.0.1", "[::1]"].includes(host)) return new Response("Not found", { status: 404 });
  const body = await request.json().catch(() => null);
  const doc = sanitizeDoc(body?.doc);
  if (!doc) return Response.json({ ok: false, message: "The page could not be read." }, { status: 400 });
  doc.updatedAt = new Date().toISOString();
  await writeFile(FILE, JSON.stringify(doc, null, 2) + "\n", "utf8");
  return Response.json({ ok: true, message: "Written to components/home/home-doc.json. Commit and push to put it live.", updatedAt: doc.updatedAt });
}
