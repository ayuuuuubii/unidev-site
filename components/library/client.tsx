"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, Download, FolderPlus, Heart, Maximize2, Monitor, Moon, Plus, Smartphone, Sun, Tablet } from "lucide-react";
import { previewDoc } from "@/lib/library/preview";

/** Small client pieces of the library: copy, download, favorites, the live preview and the code viewer. */

export function CopyButton({ text, label = "Copy", className = "lib-mini" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1400); } catch {}
      }}
    >
      {done ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {done ? "Copied" : label}
    </button>
  );
}

export function download(name: string, content: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function FavoriteButton({ kind, item, initial = false }: { kind: "resource" | "icon" | "font" | "color"; item: string; initial?: boolean }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  // Pages are cached for everyone, so the saved state is read per visitor after load.
  useEffect(() => {
    let live = true;
    fetch(`/api/library/favorite?kind=${kind}&item=${encodeURIComponent(item)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (live && typeof j?.on === "boolean") setOn(j.on); })
      .catch(() => {});
    return () => { live = false; };
  }, [kind, item]);
  return (
    <button
      type="button"
      className={`lib-mini${on ? " is-on" : ""}`}
      aria-pressed={on}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const res = await fetch("/api/library/favorite", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, item }) }).catch(() => null);
        setBusy(false);
        if (res?.status === 401) return router.push(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
        const j = await res?.json().catch(() => null);
        if (res?.ok && typeof j?.on === "boolean") setOn(j.on);
      }}
    >
      <Heart aria-hidden="true" fill={on ? "currentColor" : "none"} /> {on ? "Saved" : "Save"}
    </button>
  );
}

const DEVICES = [
  { id: "desktop", label: "Desktop", width: "100%", Icon: Monitor },
  { id: "tablet", label: "Tablet", width: "768px", Icon: Tablet },
  { id: "mobile", label: "Mobile", width: "375px", Icon: Smartphone },
] as const;

/** Live preview in a sandboxed frame: device widths, light/dark background, fullscreen. */
export function Playground({ html, css, tailwind, tw4 = false, full = false, darkHtml, title }: { html: string; css: string; tailwind: boolean; tw4?: boolean; full?: boolean; darkHtml?: string; title: string }) {
  const [device, setDevice] = useState<(typeof DEVICES)[number]["id"]>("desktop");
  const [dark, setDark] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const width = DEVICES.find((d) => d.id === device)!.width;
  return (
    <div className="lib-play" ref={box}>
      <div className="lib-play-bar">
        <div role="group" aria-label="Preview size" className="lib-seg">
          {DEVICES.map(({ id, label, Icon }) => (
            <button key={id} type="button" aria-pressed={device === id} onClick={() => setDevice(id)} aria-label={label} title={label}><Icon aria-hidden="true" /></button>
          ))}
        </div>
        <div className="lib-seg">
          <button type="button" aria-pressed={!dark} onClick={() => setDark(false)} aria-label="Light background" title="Light"><Sun aria-hidden="true" /></button>
          <button type="button" aria-pressed={dark} onClick={() => setDark(true)} aria-label="Dark background" title="Dark"><Moon aria-hidden="true" /></button>
        </div>
        <button type="button" className="lib-mini" onClick={() => box.current?.requestFullscreen?.()}><Maximize2 aria-hidden="true" /> Fullscreen</button>
      </div>
      <div className={`lib-play-stage${dark ? " is-dark" : ""}`}>
        <iframe
          title={`Live preview of ${title}`}
          sandbox={tailwind || tw4 ? "allow-scripts" : ""}
          srcDoc={previewDoc({ html: dark && darkHtml ? darkHtml : html, css, tailwind, tw4, full, dark })}
          style={{ width, maxWidth: "100%" }}
        />
      </div>
    </div>
  );
}

export type CodeFile = { path: string; kind: string; content: string; html: string };
const KIND_LABEL: Record<string, string> = { html: "HTML", css: "CSS", js: "JavaScript", jsx: "React", tsx: "React", ts: "TypeScript", vue: "Vue", json: "JSON" };

/** Source tabs with server-highlighted code, copy and download of each file the license lets us redistribute. */
export function CodeTabs({ files, downloadable }: { files: CodeFile[]; downloadable: boolean }) {
  const [i, setI] = useState(0);
  const f = files[Math.min(i, files.length - 1)]!;
  return (
    <div className="lib-code">
      <div className="lib-code-bar">
        <div role="tablist" aria-label="Source files" className="lib-code-tabs">
          {files.map((file, n) => (
            <button key={file.path} role="tab" type="button" aria-selected={n === i} onClick={() => setI(n)}>
              {KIND_LABEL[file.kind] ?? file.kind} <small>{file.path.split("/").pop()}</small>
            </button>
          ))}
        </div>
        <div className="lib-code-actions">
          <CopyButton text={f.content} label="Copy code" />
          {downloadable && (
            <button type="button" className="lib-mini" onClick={() => download(f.path.split("/").pop() || "file.txt", f.content)}><Download aria-hidden="true" /> Download</button>
          )}
        </div>
      </div>
      <div role="tabpanel" className="lib-code-body" dangerouslySetInnerHTML={{ __html: f.html }} />
    </div>
  );
}

async function collectionsApi(body: Record<string, unknown>) {
  const res = await fetch("/api/library/collections", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const json = await res?.json().catch(() => null);
  return { status: res?.status ?? 0, ok: Boolean(res?.ok), json };
}

/** "Add to collection": a small menu listing the user's collections with a check for each, plus a quick create. */
export function CollectionButton({ kind, item }: { kind: "resource" | "icon" | "font" | "color"; item: string }) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<{ id: string; name: string; has: boolean }[] | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  const load = async () => {
    const r = await collectionsApi({ action: "for", kind, item });
    if (r.status === 401) return router.push(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
    if (r.ok) setList(r.json.collections);
    else setError(r.json?.error ?? "Could not load collections.");
  };
  const toggle = async (id: string) => {
    const r = await collectionsApi({ action: "toggle", id, kind, item });
    if (r.ok) setList((l) => l?.map((c) => (c.id === id ? { ...c, has: r.json.on } : c)) ?? l);
    else setError(r.json?.error ?? "Could not update.");
  };
  const create = async () => {
    if (!name.trim()) return;
    const r = await collectionsApi({ action: "save", name });
    if (!r.ok) return setError(r.json?.error ?? "Could not create.");
    setName("");
    await toggle(r.json.id);
    await load();
  };
  return (
    <div className="lib-collect">
      <button type="button" className="lib-mini" aria-expanded={open} onClick={() => { const next = !open; setOpen(next); setError(""); if (next) load(); }}>
        <FolderPlus aria-hidden="true" /> Collect
      </button>
      {open && (
        <div className="lib-collect-menu" role="dialog" aria-label="Add to collection">
          {list === null && !error ? <p className="lib-muted">Loading…</p> : null}
          {list?.length === 0 && <p className="lib-muted">No collections yet. Create one below.</p>}
          {list?.map((c) => (
            <label key={c.id} className="lib-collect-row">
              <input type="checkbox" checked={c.has} onChange={() => toggle(c.id)} /> <span>{c.name}</span>
            </label>
          ))}
          <form className="lib-collect-new" onSubmit={(e) => { e.preventDefault(); create(); }}>
            <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="New collection" aria-label="New collection name" />
            <button type="submit" className="lib-mini" aria-label="Create collection"><Plus aria-hidden="true" /></button>
          </form>
          {error && <p className="lib-error" role="alert">{error}</p>}
          <Link className="mk-link lib-small" href="/library/collections">Manage collections</Link>
        </div>
      )}
    </div>
  );
}

/** Rename or delete one of the user's collections. */
export function CollectionActions({ id, name, description }: { id: string; name: string; description: string | null }) {
  const [editing, setEditing] = useState(false);
  const [n, setN] = useState(name);
  const [d, setD] = useState(description ?? "");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();
  if (!editing) {
    // Two-step delete in the page itself (no browser dialog): Delete, then "Yes, delete" or Cancel.
    return (
      <div className="lib-row">
        {!confirming ? (
          <>
            <button type="button" className="lib-mini" onClick={() => setEditing(true)}>Rename</button>
            <button type="button" className="lib-mini" onClick={() => { setError(""); setConfirming(true); }}>Delete</button>
          </>
        ) : (
          <div role="group" aria-label="Confirm deletion" className="lib-row lib-confirm">
            <span>Delete &ldquo;{name}&rdquo;? The items stay in the library.</span>
            <button type="button" className="lib-mini lib-danger" disabled={deleting} autoFocus onClick={async () => {
              setDeleting(true);
              const r = await collectionsApi({ action: "delete", id });
              if (r.ok) { router.push("/library/collections"); router.refresh(); return; }
              setDeleting(false);
              setError(r.json?.error ?? "Could not delete.");
            }}>{deleting ? "Deleting…" : "Yes, delete"}</button>
            <button type="button" className="lib-mini" disabled={deleting} onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        )}
        {error && <span className="lib-error" role="alert">{error}</span>}
      </div>
    );
  }
  return (
    <form className="lib-row" onSubmit={async (e) => {
      e.preventDefault();
      const r = await collectionsApi({ action: "save", id, name: n, description: d });
      if (!r.ok) return setError(r.json?.error ?? "Could not save.");
      setEditing(false); router.refresh();
    }}>
      <input className="lib-input" value={n} maxLength={80} onChange={(e) => setN(e.target.value)} aria-label="Name" />
      <input className="lib-input" value={d} maxLength={300} onChange={(e) => setD(e.target.value)} placeholder="Description (optional)" aria-label="Description" />
      <button type="submit" className="mk-btn mk-btn-ink mk-btn-sm">Save</button>
      <button type="button" className="lib-mini" onClick={() => setEditing(false)}>Cancel</button>
      {error && <span className="lib-error" role="alert">{error}</span>}
    </form>
  );
}

/** Create a collection from the collections page. */
export function NewCollection() {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  return (
    <form className="lib-row" onSubmit={async (e) => {
      e.preventDefault();
      const r = await collectionsApi({ action: "save", name });
      if (r.status === 401) return router.push("/login?next=/library/collections");
      if (!r.ok) return setError(r.json?.error ?? "Could not create.");
      router.push(`/library/collections/${r.json.id}`);
    }}>
      <input className="lib-input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Name a new collection" aria-label="New collection name" required />
      <button type="submit" className="mk-btn mk-btn-ink mk-btn-sm"><Plus aria-hidden="true" /> Create</button>
      {error && <span className="lib-error" role="alert">{error}</span>}
    </form>
  );
}
