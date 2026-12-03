import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { verifyFile } from "@/lib/files";

// Streams a ZIP from private storage for a valid, unexpired signed link (made by /api/files/<productId>).
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const f = q.get("f") ?? "";
  if (!verifyFile(f, q.get("e"), q.get("s"))) {
    return new Response("This download link has expired. Go back to My Downloads and press Download again.", { status: 403 });
  }
  try {
    const bytes = await readFile(join(process.cwd(), "private", "zips", f));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${f}"`,
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return new Response("File not found. Please open a support ticket and we'll fix it.", { status: 404 });
  }
}
