import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { isStorageKey, isZipName, STORAGE_PREFIX } from "@/lib/files";

/*
 * Reads the product ZIPs in ./private/zips without unpacking them to disk: the list of files from the ZIP's central
 * directory, and one file's bytes on request. Used by the MCP server so a customer's Claude can read the designs
 * they own. Only stored and deflated entries (what every zip tool writes) are supported.
 */
export type ZipEntry = { path: string; size: number; method: number; compSize: number; offset: number };
type Zip = { buf: Buffer; entries: ZipEntry[] };

const cache = new Map<string, Zip>();

export async function openZip(file: string): Promise<Zip> {
  if (!isZipName(file) && !isStorageKey(file)) throw new Error("Bad file name");
  const hit = cache.get(file);
  if (hit) return hit;
  const buf = isStorageKey(file) ? await fromStorage(file.slice(STORAGE_PREFIX.length)) : await readFile(join(process.cwd(), "private", "zips", file));

  // The end-of-central-directory record sits in the last 64 KiB (22 bytes plus an optional comment).
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("Not a ZIP file");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);

  const entries: ZipEntry[] = [];
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const compSize = buf.readUInt32LE(p + 20);
    const size = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const offset = buf.readUInt32LE(p + 42);
    const path = buf.toString("utf8", p + 46, p + 46 + nameLen).replace(/\\/g, "/");
    if (!path.endsWith("/") && !path.startsWith("__MACOSX/") && !path.endsWith(".DS_Store")) {
      entries.push({ path, size, method, compSize, offset });
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  const zip = { buf, entries };
  cache.set(file, zip);
  return zip;
}

async function fromStorage(path: string) {
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const { data, error } = await supabaseAdmin().storage.from("products").download(path);
  if (error || !data) throw new Error("ZIP not found in storage");
  return Buffer.from(await data.arrayBuffer());
}

export function readEntry(zip: Zip, entry: ZipEntry): Buffer {
  const { buf } = zip;
  const h = entry.offset;
  if (buf.readUInt32LE(h) !== 0x04034b50) throw new Error("Broken ZIP entry");
  const start = h + 30 + buf.readUInt16LE(h + 26) + buf.readUInt16LE(h + 28);
  const data = buf.subarray(start, start + entry.compSize);
  if (entry.method === 0) return Buffer.from(data);
  if (entry.method === 8) return inflateRawSync(data);
  throw new Error(`Unsupported compression (${entry.method})`);
}
