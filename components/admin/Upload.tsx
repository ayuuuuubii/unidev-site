"use client";

import { useRef, useState } from "react";
import { ImageUp, Loader2, X } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";

const safe = (name: string) => name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "").slice(-60);

/**
 * Uploads a file straight from the browser to Supabase Storage as the signed-in admin (the storage policies only let
 * admins write). Images go to the public "media" bucket and come back as a public URL; ZIPs go to the private
 * "products" bucket and come back as a "storage:<path>" key.
 */
export async function uploadFile(file: File, kind: "media" | "zip") {
  const db = supabaseBrowser();
  const path = `${kind === "zip" ? "zips" : "img"}/${Date.now().toString(36)}-${safe(file.name)}`;
  const bucket = kind === "zip" ? "products" : "media";
  const { error } = await db.storage.from(bucket).upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) throw new Error(error.message);
  return kind === "zip" ? `storage:${path}` : db.storage.from("media").getPublicUrl(path).data.publicUrl;
}

/** One image: a preview, a URL field you can paste into, and an Upload button. */
export function ImageInput({ value, onChange, name, label }: { value: string; onChange?: (v: string) => void; name?: string; label?: string }) {
  const [url, setUrl] = useState(value ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const set = (v: string) => { setUrl(v); onChange?.(v); };

  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true); setErr("");
    try { set(await uploadFile(f, "media")); } catch (e) { setErr(e instanceof Error ? e.message : "Upload failed"); }
    setBusy(false);
  };

  return (
    <div className="ad-image">
      {label && <span className="ad-label">{label}</span>}
      <div className="ad-image-row">
        <span className="ad-thumb">{url ? <img src={url} alt="" /> : <ImageUp aria-hidden="true" />}</span>
        <input className="ad-input" name={name} value={url} onChange={(e) => set(e.target.value)} placeholder="Paste an image URL or upload" />
        <button type="button" className="mk-btn mk-btn-line mk-btn-sm" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="ad-spin" aria-hidden="true" /> : <ImageUp aria-hidden="true" />} Upload
        </button>
        {url && <button type="button" className="ad-icon-btn" aria-label="Remove image" onClick={() => set("")}><X aria-hidden="true" /></button>}
      </div>
      <input ref={input} type="file" accept="image/*,video/mp4,video/webm" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {err && <small className="ad-err">{err}</small>}
    </div>
  );
}

/** A list of images (a product gallery), each uploadable, reorderable by removing and re-adding. */
export function GalleryInput({ name, value }: { name: string; value: string[] }) {
  const [list, setList] = useState<string[]>(value);
  return (
    <div className="ad-gallery">
      <input type="hidden" name={name} value={JSON.stringify(list.filter(Boolean))} />
      {list.map((src, i) => (
        <ImageInput key={`${i}-${list.length}`} value={src} onChange={(v) => setList((l) => l.map((x, n) => (n === i ? v : x)))} />
      ))}
      <button type="button" className="mk-btn mk-btn-line mk-btn-sm" onClick={() => setList((l) => [...l, ""])}>Add an image</button>
    </div>
  );
}

/** The product's ZIP package: keeps the current file, or uploads a new one to private storage. */
export function ZipInput({ name, value }: { name: string; value: string }) {
  const [key, setKey] = useState(value);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const pick = async (f?: File) => {
    if (!f) return;
    if (!/\.zip$/i.test(f.name)) { setErr("Choose a .zip file."); return; }
    setBusy(true); setErr("");
    try { setKey(await uploadFile(f, "zip")); } catch (e) { setErr(e instanceof Error ? e.message : "Upload failed"); }
    setBusy(false);
  };
  return (
    <div className="ad-image">
      <input type="hidden" name={name} value={key} />
      <div className="ad-image-row">
        <code className="ad-input" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{key || "No file yet"}</code>
        <button type="button" className="mk-btn mk-btn-line mk-btn-sm" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="ad-spin" aria-hidden="true" /> : <ImageUp aria-hidden="true" />} {key ? "Replace ZIP" : "Upload ZIP"}
        </button>
      </div>
      <input ref={input} type="file" accept=".zip,application/zip" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {err && <small className="ad-err">{err}</small>}
    </div>
  );
}
