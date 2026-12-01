import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isZipFile, verifyDownload } from "@/lib/delivery";

// Serves a template ZIP only for a valid, unexpired signed link (created when an order completes).
export async function GET(request: Request) {
  const secret = process.env.DOWNLOAD_SECRET;
  if (!secret) return new Response("Downloads are not configured.", { status: 503 });

  const q = new URL(request.url).searchParams;
  const file = q.get("f") ?? "";
  if (!isZipFile(file) || !verifyDownload(file, q.get("e"), q.get("s"), secret)) {
    return new Response("This download link is invalid or has expired. Contact us and we'll send a new one.", { status: 403 });
  }

  try {
    const bytes = await readFile(join(process.cwd(), "private", "zips", file));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${file}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("File not found.", { status: 404 });
  }
}
