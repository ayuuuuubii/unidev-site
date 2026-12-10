"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Download, Heart, Maximize2, Monitor, Moon, Smartphone, Sun, Tablet } from "lucide-react";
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
export function Playground({ html, css, tailwind, title }: { html: string; css: string; tailwind: boolean; title: string }) {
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
          sandbox={tailwind ? "allow-scripts" : ""}
          srcDoc={previewDoc({ html, css, tailwind, dark })}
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
