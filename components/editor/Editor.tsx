"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ChevronDown, ChevronRight, Code2, Copy, Eye, EyeOff, GripVertical, History, ImageIcon, Monitor, Plus, Redo2, Rocket,
  Save, Smartphone, Tablet, Trash2, Type, Undo2, Upload, X,
} from "lucide-react";
import {
  BP_WIDTH, BPS, newId, SECTION_TYPES, TYPES, withDefaults,
  type Bp, type Field, type HomeDoc, type Section, type SectionType, type Styles,
} from "@/components/home/doc";
import { getVersion, listVersions, publish, saveDraft, uploadImage } from "@/app/editor/actions";
import type { FromCanvas, ToCanvas } from "./protocol";
import "./editor.css";

/**
 * The live editor (/editor). Left: the page's sections and their fields. Centre: the real page in a frame at
 * desktop, tablet or phone width. Right: the selected element's content and its style for the current screen size.
 * Changes stay in the browser (with undo/redo), are saved as a draft automatically, and go live with Publish.
 * In local development, "Write to code" also saves the page into components/home/home-doc.json.
 */

type Sel = { key: string; kind: string; computed: Record<string, string> } | null;
type Status = { kind: "ok" | "error" | "info"; text: string } | null;

const clone = <T,>(v: T): T => structuredClone(v);
const BP_ICON = { desktop: Monitor, tablet: Tablet, phone: Smartphone } as const;
const BP_LABEL = { desktop: "Desktop", tablet: "Tablet", phone: "Phone" } as const;

export function Editor({ initial, live, dev }: { initial: HomeDoc; live: HomeDoc; dev: boolean }) {
  const [doc, setDocState] = useState<HomeDoc>(initial);
  const docRef = useRef(doc);
  const past = useRef<HomeDoc[]>([]);
  const future = useRef<HomeDoc[]>([]);
  const lastMerge = useRef<{ key: string; at: number } | null>(null);
  const [, setHistTick] = useState(0);
  const [bp, setBp] = useState<Bp>("desktop");
  const [sel, setSel] = useState<Sel>(null);
  const [tab, setTab] = useState<"content" | "style">("content");
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ w: 1200, h: 800 });

  // ───────── Document and history ─────────
  const setDoc = useCallback((next: HomeDoc, mergeKey?: string) => {
    const now = Date.now();
    const merge = mergeKey && lastMerge.current?.key === mergeKey && now - lastMerge.current.at < 900;
    if (!merge) {
      past.current.push(docRef.current);
      if (past.current.length > 150) past.current.shift();
    }
    lastMerge.current = mergeKey ? { key: mergeKey, at: now } : null;
    future.current = [];
    docRef.current = next;
    setDocState(next);
    setDirty(true);
    setHistTick((t) => t + 1);
  }, []);
  const change = useCallback((fn: (d: HomeDoc) => void, mergeKey?: string) => {
    const d = clone(docRef.current);
    fn(d);
    setDoc(d, mergeKey);
  }, [setDoc]);
  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(docRef.current);
    docRef.current = prev;
    lastMerge.current = null;
    setDocState(prev);
    setDirty(true);
    setHistTick((t) => t + 1);
  }, []);
  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(docRef.current);
    docRef.current = next;
    lastMerge.current = null;
    setDocState(next);
    setDirty(true);
    setHistTick((t) => t + 1);
  }, []);

  // ───────── Canvas ─────────
  const send = useCallback((m: ToCanvas) => frame.current?.contentWindow?.postMessage({ src: "ued", ...m }, location.origin), []);
  const selectKey = useCallback((key: string | null, scroll = true) => send({ type: "select", key, scroll }), [send]);
  const save = useCallback(async (quiet = false) => {
    setBusy("save");
    const r = await saveDraft(docRef.current);
    setBusy(null);
    if (r.ok) {
      setDirty(false);
      setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      if (!quiet) setStatus({ kind: "ok", text: r.message ?? "Saved." });
    } else setStatus({ kind: "error", text: r.message });
  }, []);

  const onKey = useCallback(
    (key: string, mod: boolean, shift: boolean) => {
      if (mod && key === "z") return shift ? redo() : undo();
      if (mod && key === "y") return redo();
      if (mod && key === "s") return void save();
    },
    [undo, redo, save],
  );

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.src !== "ued") return;
      const m = e.data as FromCanvas;
      if (m.type === "ready") send({ type: "doc", doc: docRef.current });
      if (m.type === "select") setSel(m.key ? { key: m.key, kind: m.kind, computed: m.computed } : null);
      if (m.type === "text" && m.value !== null) {
        const [id, field] = m.key.split(".");
        const value = m.value.replace(/\s+$/, "");
        const s = docRef.current.sections.find((x) => x.id === id);
        if (s && field && withDefaults(s).props[field] !== value) change((d) => void (d.sections.find((x) => x.id === id)!.props[field] = value));
        else send({ type: "doc", doc: docRef.current });
      }
      // A cancelled edit: send the document back so the canvas re-mounts with the original text.
      if (m.type === "text" && m.value === null) send({ type: "doc", doc: docRef.current });
      if (m.type === "key") onKey(m.key, m.mod, m.shift);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [send, change, onKey]);

  useEffect(() => {
    send({ type: "doc", doc });
  }, [doc, send]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if ((e.metaKey || e.ctrlKey) && ["z", "y", "s"].includes(e.key.toLowerCase())) {
        if (e.key.toLowerCase() !== "s" && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
        e.preventDefault();
        onKey(e.key.toLowerCase(), true, e.shiftKey);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onKey]);

  // Autosave the draft a few seconds after the last change; warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => void save(true), 4000);
    return () => clearTimeout(t);
  }, [doc, dirty, save]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => dirty && e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (!status) return;
    const t = setTimeout(() => setStatus(null), status.kind === "error" ? 8000 : 3500);
    return () => clearTimeout(t);
  }, [status]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setStageSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const width = BP_WIDTH[bp];
  const scale = Math.min(1, (stageSize.w - 48) / width);

  // ───────── Section and style operations ─────────
  const sectionOf = (key: string | null | undefined) => (key ? doc.sections.find((s) => s.id === key.split(".")[0]) : undefined);
  const setProp = (id: string, field: string, value: string) =>
    change((d) => void (d.sections.find((s) => s.id === id)!.props[field] = value), `prop:${id}.${field}`);
  const setStyle = (key: string, prop: string, value: string) =>
    change((d) => {
      const per = (d.styles[key] ??= {});
      const decl = (per[bp] ??= {});
      if (value.trim()) decl[prop] = value.trim();
      else delete decl[prop];
      if (!Object.keys(decl).length) delete per[bp];
      if (!Object.keys(per).length) delete d.styles[key];
    }, `style:${key}.${bp}.${prop}`);
  const resetStyles = (key: string) =>
    change((d) => {
      delete d.styles[key]?.[bp];
      if (d.styles[key] && !Object.keys(d.styles[key]).length) delete d.styles[key];
    });
  const move = (from: number, to: number) =>
    change((d) => {
      const [s] = d.sections.splice(from, 1);
      d.sections.splice(to, 0, s);
    });
  const toggleHidden = (id: string) =>
    change((d) => {
      const s = d.sections.find((x) => x.id === id)!;
      s.hidden = s.hidden ? undefined : true;
    });
  const duplicate = (id: string) =>
    change((d) => {
      const i = d.sections.findIndex((x) => x.id === id);
      const src = d.sections[i];
      const copyId = newId(src.type, d.sections.map((x) => x.id));
      d.sections.splice(i + 1, 0, { ...clone(src), id: copyId });
      copyStyles(d.styles, id, copyId);
    });
  const remove = (id: string) => {
    change((d) => {
      d.sections = d.sections.filter((x) => x.id !== id);
      for (const k of Object.keys(d.styles)) if (k === id || k.startsWith(id + ".")) delete d.styles[k];
    });
    if (sel && sectionOf(sel.key)?.id === id) selectKey(null, false);
  };
  const add = (type: SectionType) => {
    const afterId = sectionOf(sel?.key)?.id;
    const id = docRef.current.sections.some((s) => s.id === type) ? newId(type, docRef.current.sections.map((s) => s.id)) : type;
    change((d) => {
      const i = afterId ? d.sections.findIndex((s) => s.id === afterId) + 1 : d.sections.length;
      d.sections.splice(i, 0, { id, type, props: {} });
    });
    setTimeout(() => selectKey(id), 150);
  };

  // ───────── Publishing ─────────
  const doPublish = async (note: string) => {
    setBusy("publish");
    const r = await publish(docRef.current, note);
    setBusy(null);
    if (r.ok) {
      setDirty(false);
      setStatus({ kind: "ok", text: r.message ?? "Published." });
    } else setStatus({ kind: "error", text: r.message });
    return r.ok;
  };
  const writeToCode = async () => {
    setBusy("code");
    const res = await fetch("/api/dev-doc", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ doc: docRef.current }) });
    const r = await res.json().catch(() => ({ ok: false, message: "The dev server did not answer." }));
    setBusy(null);
    setStatus({ kind: r.ok ? "ok" : "error", text: r.message });
  };
  const restore = async (id: number | "live") => {
    if (id === "live") return change((d) => Object.assign(d, clone(live)));
    const r = await getVersion(id);
    if (r.ok && r.data) {
      const v = r.data;
      change((d) => Object.assign(d, clone(v)));
      setStatus({ kind: "info", text: "Version loaded in the editor. Publish to put it live." });
    } else if (!r.ok) setStatus({ kind: "error", text: r.message });
  };

  const selSection = sectionOf(sel?.key);
  const selField = sel?.key.includes(".") ? sel.key.split(".")[1] : undefined;

  return (
    <div className="ed fixed inset-0 flex flex-col bg-[#0f0f12] text-[13px] text-[#e8e8ee]">
      {/* ───────── Top bar ───────── */}
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-white/8 bg-[#16161b] px-3">
        <Link href="/admin" className="ed-icon" title="Back to the admin" aria-label="Back to the admin">
          <ArrowLeft size={16} />
        </Link>
        <div className="flex items-center gap-2">
          <span className="font-semibold">Home</span>
          <span className="rounded bg-white/6 px-1.5 py-0.5 text-[11px] text-white/55">{dirty ? "Unsaved changes" : savedAt ? `Draft saved ${savedAt}` : "Up to date"}</span>
        </div>
        <div className="mx-auto flex items-center gap-1 rounded-lg bg-black/40 p-0.5" role="radiogroup" aria-label="Screen size">
          {BPS.map((b) => {
            const I = BP_ICON[b];
            return (
              <button key={b} type="button" role="radio" aria-checked={bp === b} title={`${BP_LABEL[b]} · ${BP_WIDTH[b]}px`} onClick={() => setBp(b)} className={`ed-seg ${bp === b ? "ed-seg-on" : ""}`}>
                <I size={15} />
                <span className="hidden xl:inline">{BP_LABEL[b]}</span>
              </button>
            );
          })}
          <span className="px-2 text-[11px] tabular-nums text-white/45">{Math.round(scale * 100)}%</span>
        </div>
        <button type="button" className="ed-icon" onClick={undo} disabled={!past.current.length} title="Undo (Ctrl Z)" aria-label="Undo">
          <Undo2 size={16} />
        </button>
        <button type="button" className="ed-icon" onClick={redo} disabled={!future.current.length} title="Redo (Ctrl Shift Z)" aria-label="Redo">
          <Redo2 size={16} />
        </button>
        <Versions onRestore={restore} />
        {dev && (
          <button type="button" className="ed-btn" onClick={writeToCode} disabled={busy === "code"} title="Save the page into components/home/home-doc.json">
            <Code2 size={15} />
            Write to code
          </button>
        )}
        <button type="button" className="ed-btn" onClick={() => save()} disabled={busy === "save"}>
          <Save size={15} />
          Save draft
        </button>
        <PublishButton busy={busy === "publish"} onPublish={doPublish} />
      </header>

      <div className="flex min-h-0 flex-1">
        {/* ───────── Layers ───────── */}
        <aside className="ed-panel w-[260px] border-r">
          <div className="flex items-center justify-between px-3 pb-2 pt-3">
            <h2 className="ed-h">Layers</h2>
            <AddSection onAdd={add} />
          </div>
          <LayerList doc={doc} selKey={sel?.key ?? null} onSelect={selectKey} onMove={move} onToggle={toggleHidden} onDuplicate={duplicate} onRemove={remove} />
          <p className="mt-auto border-t border-white/6 px-3 py-3 text-[11.5px] leading-relaxed text-white/40">
            Click to select. Double-click a text to type over it. Alt-click selects the whole section.
          </p>
        </aside>

        {/* ───────── Canvas ───────── */}
        <main ref={stage} className="relative min-w-0 flex-1 overflow-hidden bg-[#0b0b0e] [background-image:radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:18px_18px]">
          <div
            style={{
              position: "absolute",
              top: 24,
              left: Math.max(24, (stageSize.w - width * scale) / 2),
              width,
              height: (stageSize.h - 24) / scale,
              transform: `scale(${scale})`,
              transformOrigin: "0 0",
            }}
          >
            <iframe ref={frame} src="/editor/canvas" title="Page canvas" className="size-full rounded-t-md bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]" />
          </div>
          {status && (
            <div role="status" className={`absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-lg px-3.5 py-2 text-[12.5px] shadow-lg ${status.kind === "error" ? "bg-[#3a1216] text-[#ffb4bd]" : status.kind === "ok" ? "bg-[#10281c] text-[#9ff0c4]" : "bg-[#1b1b40] text-[#c9c9ff]"}`}>
              {status.text}
              <button type="button" onClick={() => setStatus(null)} aria-label="Dismiss" className="opacity-70 hover:opacity-100">
                <X size={13} />
              </button>
            </div>
          )}
        </main>

        {/* ───────── Inspector ───────── */}
        <aside className="ed-panel w-[300px] border-l">
          {!selSection ? (
            <div className="px-4 py-5 text-white/50">
              <h2 className="ed-h mb-2">Nothing selected</h2>
              <p className="leading-relaxed">Select an element on the page or in the layers to change its words, pictures and style.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 px-3 pt-3">
                <span className="truncate rounded bg-[#1a1aff] px-1.5 py-0.5 text-[11px] font-medium text-white">{sel!.key}</span>
                <span className="ml-auto text-[11px] text-white/40">{TYPES[selSection.type].label}</span>
              </div>
              <div className="mx-3 mt-3 flex rounded-lg bg-black/40 p-0.5">
                {(["content", "style"] as const).map((t) => (
                  <button key={t} type="button" onClick={() => setTab(t)} className={`ed-seg flex-1 justify-center ${tab === t ? "ed-seg-on" : ""}`}>
                    {t === "content" ? "Content" : `Style · ${BP_LABEL[bp]}`}
                  </button>
                ))}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6 pt-3">
                {tab === "content" ? (
                  <ContentPanel s={withDefaults(selSection)} focus={selField} onChange={setProp} onSelect={selectKey} onError={(text) => setStatus({ kind: "error", text })} />
                ) : (
                  <StylePanel k={sel!.key} bp={bp} styles={doc.styles} computed={sel!.computed} onChange={setStyle} onReset={resetStyles} />
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function copyStyles(styles: Styles, from: string, to: string) {
  for (const k of Object.keys(styles)) {
    if (k === from) styles[to] = clone(styles[k]);
    else if (k.startsWith(from + ".")) styles[to + k.slice(from.length)] = clone(styles[k]);
  }
}

// ───────── Layers ─────────

function LayerList({ doc, selKey, onSelect, onMove, onToggle, onDuplicate, onRemove }: {
  doc: HomeDoc; selKey: string | null;
  onSelect: (k: string) => void; onMove: (a: number, b: number) => void; onToggle: (id: string) => void; onDuplicate: (id: string) => void; onRemove: (id: string) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const selId = selKey?.split(".")[0];
  useEffect(() => {
    if (selId) setOpen(selId);
  }, [selId]);
  return (
    <ul className="min-h-0 flex-1 overflow-y-auto px-1.5" aria-label="Sections">
      {doc.sections.map((s, i) => {
        const isOpen = open === s.id;
        const fields = TYPES[s.type].fields.filter((f) => f.kind !== "link");
        return (
          <li
            key={s.id}
            draggable
            onDragStart={(e) => {
              setDrag(i);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(i);
            }}
            onDragEnd={() => {
              setDrag(null);
              setOver(null);
            }}
            onDrop={() => {
              if (drag !== null && drag !== i) onMove(drag, i);
              setDrag(null);
              setOver(null);
            }}
            className={`${over === i && drag !== null && drag !== i ? "shadow-[inset_0_2px_0_#1a1aff]" : ""} ${drag === i ? "opacity-40" : ""}`}
          >
            <div className={`ed-row group ${selKey === s.id ? "ed-row-on" : ""} ${s.hidden ? "text-white/35" : ""}`}>
              <GripVertical size={13} className="shrink-0 cursor-grab text-white/25" aria-hidden="true" />
              <button type="button" className="text-white/50" onClick={() => setOpen(isOpen ? null : s.id)} aria-label={isOpen ? "Collapse" : "Expand"} aria-expanded={isOpen}>
                {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              </button>
              <button type="button" className="min-w-0 flex-1 truncate text-left" onClick={() => onSelect(s.id)}>
                {TYPES[s.type].label}
                {s.id !== s.type && <span className="text-white/35"> · {s.id}</span>}
              </button>
              <span className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
                <button type="button" className="ed-mini" onClick={() => onDuplicate(s.id)} title="Duplicate" aria-label={`Duplicate ${TYPES[s.type].label}`}>
                  <Copy size={12} />
                </button>
                <button type="button" className="ed-mini" onClick={() => onRemove(s.id)} title="Delete" aria-label={`Delete ${TYPES[s.type].label}`}>
                  <Trash2 size={12} />
                </button>
              </span>
              <button type="button" className={`ed-mini ${s.hidden ? "" : "opacity-0 group-hover:opacity-100"}`} onClick={() => onToggle(s.id)} title={s.hidden ? "Show" : "Hide"} aria-label={s.hidden ? "Show section" : "Hide section"}>
                {s.hidden ? <EyeOff size={12} /> : <Eye size={12} />}
              </button>
            </div>
            {isOpen && (
              <ul className="mb-1 ml-7 border-l border-white/8 pl-1.5">
                {fields.map((f) => {
                  const key = `${s.id}.${f.key}`;
                  const I = f.kind === "image" ? ImageIcon : Type;
                  return (
                    <li key={f.key}>
                      <button type="button" onClick={() => onSelect(key)} className={`ed-row w-full text-left ${selKey === key ? "ed-row-on" : "text-white/65"}`}>
                        <I size={12} className="shrink-0 opacity-60" />
                        <span className="truncate">{f.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function AddSection({ onAdd }: { onAdd: (t: SectionType) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button type="button" className="ed-icon" onClick={() => setOpen((o) => !o)} aria-expanded={open} title="Add a section" aria-label="Add a section">
        <Plus size={15} />
      </button>
      {open && (
        <div className="ed-pop left-0 w-[200px]" role="menu">
          <p className="px-2.5 pb-1 pt-1.5 text-[11px] text-white/40">Add after the selected section</p>
          {SECTION_TYPES.map((t) => (
            <button key={t} type="button" role="menuitem" className="ed-row w-full text-left" onClick={() => (onAdd(t), setOpen(false))}>
              {TYPES[t].label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ───────── Content ─────────

function ContentPanel({ s, focus, onChange, onSelect, onError }: {
  s: Section; focus?: string; onChange: (id: string, field: string, value: string) => void; onSelect: (k: string) => void; onError: (t: string) => void;
}) {
  const fields = TYPES[s.type].fields;
  // The selected field first, then the rest of the section.
  const ordered = useMemo(() => (focus ? [...fields.filter((f) => f.key === focus), ...fields.filter((f) => f.key !== focus)] : fields), [fields, focus]);
  const focusRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    focusRef.current?.scrollIntoView({ block: "nearest" });
  }, [focus]);
  return (
    <div className="flex flex-col gap-3">
      {ordered.map((f) => (
        <div key={f.key} ref={f.key === focus ? focusRef : undefined} className={f.key === focus ? "rounded-lg bg-[#1a1aff]/10 p-2 ring-1 ring-[#1a1aff]/60" : ""}>
          <FieldInput f={f} value={s.props[f.key] ?? ""} onChange={(v) => onChange(s.id, f.key, v)} onFocus={() => f.kind !== "link" && onSelect(`${s.id}.${f.key}`)} onError={onError} />
        </div>
      ))}
    </div>
  );
}

function FieldInput({ f, value, onChange, onFocus, onError }: { f: Field; value: string; onChange: (v: string) => void; onFocus: () => void; onError: (t: string) => void }) {
  const id = `fld-${f.key}`;
  const [uploading, setUploading] = useState(false);
  if (f.kind === "image") {
    const upload = async (file: File) => {
      setUploading(true);
      const form = new FormData();
      form.set("file", file);
      const r = await uploadImage(form);
      setUploading(false);
      if (r.ok && r.data) onChange(r.data.url);
      else if (!r.ok) onError(r.message);
    };
    return (
      <div>
        <label htmlFor={id} className="ed-label">{f.label}</label>
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value ? <img src={value} alt="" className="size-12 shrink-0 rounded border border-white/10 bg-[repeating-conic-gradient(#222_0_25%,#2c2c2c_0_50%)] bg-[length:10px_10px] object-cover" /> : <span className="size-12 shrink-0 rounded border border-dashed border-white/15" />}
          <label className="ed-btn cursor-pointer">
            <Upload size={14} />
            {uploading ? "Uploading…" : "Replace"}
            <input type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml" className="sr-only" disabled={uploading} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
        </div>
        <input id={id} value={value} onFocus={onFocus} onChange={(e) => onChange(e.target.value)} className="ed-input mt-2" placeholder="https://… or /home/…" spellCheck={false} />
      </div>
    );
  }
  const long = f.kind === "long" || f.kind === "list";
  return (
    <div>
      <label htmlFor={id} className="ed-label">{f.label}</label>
      {long ? (
        <textarea id={id} value={value} rows={f.kind === "list" ? 6 : 3} onFocus={onFocus} onChange={(e) => onChange(e.target.value)} className="ed-input resize-y leading-relaxed" />
      ) : (
        <input id={id} value={value} onFocus={onFocus} onChange={(e) => onChange(e.target.value)} className="ed-input" spellCheck={f.kind !== "link"} placeholder={f.kind === "link" ? "/page, #section or https://…" : undefined} />
      )}
    </div>
  );
}

// ───────── Style ─────────

type StyleField = { prop: string; label: string; kind?: "color" | "select" | "range"; options?: string[]; wide?: boolean };
const STYLE_GROUPS: { title: string; fields: StyleField[] }[] = [
  {
    title: "Text",
    fields: [
      { prop: "color", label: "Colour", kind: "color", wide: true },
      { prop: "font-size", label: "Size" },
      { prop: "font-weight", label: "Weight", kind: "select", options: ["", "300", "400", "500", "600", "700", "800", "900"] },
      { prop: "line-height", label: "Line height" },
      { prop: "letter-spacing", label: "Letter spacing" },
      { prop: "text-align", label: "Align", kind: "select", options: ["", "left", "center", "right", "justify"] },
      { prop: "text-transform", label: "Case", kind: "select", options: ["", "none", "uppercase", "lowercase", "capitalize"] },
    ],
  },
  {
    title: "Fill and border",
    fields: [
      { prop: "background-color", label: "Background", kind: "color", wide: true },
      { prop: "border-radius", label: "Radius" },
      { prop: "border", label: "Border" },
      { prop: "box-shadow", label: "Shadow", wide: true },
      { prop: "opacity", label: "Opacity", kind: "range", wide: true },
    ],
  },
  {
    title: "Layout",
    fields: [
      { prop: "padding", label: "Padding" },
      { prop: "margin", label: "Margin" },
      { prop: "gap", label: "Gap" },
      { prop: "width", label: "Width" },
      { prop: "max-width", label: "Max width" },
      { prop: "min-height", label: "Min height" },
    ],
  },
];

function StylePanel({ k, bp, styles, computed, onChange, onReset }: {
  k: string; bp: Bp; styles: Styles; computed: Record<string, string>; onChange: (k: string, p: string, v: string) => void; onReset: (k: string) => void;
}) {
  const own = styles[k]?.[bp] ?? {};
  const inherited = (prop: string) => (bp !== "desktop" ? (bp === "phone" ? styles[k]?.tablet?.[prop] ?? styles[k]?.desktop?.[prop] : styles[k]?.desktop?.[prop]) : undefined);
  const hidden = own.display === "none";
  return (
    <div className="flex flex-col gap-4">
      {bp !== "desktop" && <p className="rounded-md bg-white/5 px-2.5 py-2 text-[11.5px] leading-relaxed text-white/55">Changes here apply to {BP_LABEL[bp].toLowerCase()} screens only. Desktop values carry down unless you change them.</p>}
      {STYLE_GROUPS.map((g) => (
        <section key={g.title}>
          <h3 className="ed-h mb-2">{g.title}</h3>
          <div className="grid grid-cols-2 gap-2">
            {g.fields.map((f) => (
              <StyleInput key={f.prop} f={f} value={own[f.prop] ?? ""} placeholder={inherited(f.prop) ?? computed[f.prop] ?? ""} onChange={(v) => onChange(k, f.prop, v)} />
            ))}
          </div>
        </section>
      ))}
      <section className="flex flex-col gap-2">
        <label className="flex items-center justify-between rounded-md bg-white/5 px-2.5 py-2">
          <span>Hide on {BP_LABEL[bp].toLowerCase()}</span>
          <input type="checkbox" checked={hidden} onChange={(e) => onChange(k, "display", e.target.checked ? "none" : "")} className="accent-[#1a1aff]" />
        </label>
        <button type="button" className="ed-btn justify-center" onClick={() => onReset(k)} disabled={!Object.keys(own).length}>
          Reset {BP_LABEL[bp].toLowerCase()} styles
        </button>
      </section>
    </div>
  );
}

function StyleInput({ f, value, placeholder, onChange }: { f: StyleField; value: string; placeholder: string; onChange: (v: string) => void }) {
  const id = `sty-${f.prop}`;
  return (
    <div className={f.wide ? "col-span-2" : ""}>
      <label htmlFor={id} className="ed-label">{f.label}</label>
      {f.kind === "select" ? (
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="ed-input">
          {f.options!.map((o) => (
            <option key={o} value={o}>{o || `Auto (${placeholder})`}</option>
          ))}
        </select>
      ) : f.kind === "range" ? (
        <div className="flex items-center gap-2">
          <input id={id} type="range" min={0} max={1} step={0.05} value={value || placeholder || "1"} onChange={(e) => onChange(e.target.value)} className="flex-1 accent-[#1a1aff]" />
          <span className="w-9 text-right tabular-nums text-white/55">{Math.round(Number(value || placeholder || 1) * 100)}%</span>
        </div>
      ) : (
        <div className="flex items-center gap-1.5">
          {f.kind === "color" && (
            <input type="color" aria-label={`${f.label} picker`} value={toHex(value || placeholder)} onChange={(e) => onChange(e.target.value)} className="size-[30px] shrink-0 cursor-pointer rounded border border-white/10 bg-transparent p-0.5" />
          )}
          <input id={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="ed-input" spellCheck={false} />
        </div>
      )}
    </div>
  );
}

/** rgb()/rgba()/hex to #rrggbb for the colour picker. */
function toHex(v: string) {
  if (/^#[0-9a-f]{6}$/i.test(v)) return v;
  if (/^#[0-9a-f]{3}$/i.test(v)) return "#" + v.slice(1).split("").map((c) => c + c).join("");
  const m = v.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  return m ? "#" + [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join("") : "#000000";
}

// ───────── Versions and publish ─────────

function Versions({ onRestore }: { onRestore: (id: number | "live") => void }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<{ id: number; note: string | null; created_at: string }[] | null>(null);
  useEffect(() => {
    if (!open) return;
    listVersions().then((r) => setItems(r.ok ? r.data ?? [] : []));
  }, [open]);
  return (
    <div className="relative">
      <button type="button" className="ed-icon" onClick={() => setOpen((o) => !o)} aria-expanded={open} title="Versions" aria-label="Versions">
        <History size={16} />
      </button>
      {open && (
        <div className="ed-pop right-0 w-[280px]">
          <button type="button" className="ed-row w-full text-left" onClick={() => (onRestore("live"), setOpen(false))}>
            Back to the live page
          </button>
          <p className="px-2.5 pb-1 pt-2 text-[11px] text-white/40">Published versions</p>
          <div className="max-h-[320px] overflow-y-auto">
            {items === null && <p className="px-2.5 py-2 text-white/40">Loading…</p>}
            {items?.length === 0 && <p className="px-2.5 py-2 text-white/40">Nothing published from the editor yet.</p>}
            {items?.map((v) => (
              <button key={v.id} type="button" className="ed-row w-full flex-col items-start gap-0 text-left" onClick={() => (onRestore(v.id), setOpen(false))}>
                <span>{new Date(v.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</span>
                {v.note && <span className="truncate text-[11.5px] text-white/45">{v.note}</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PublishButton({ busy, onPublish }: { busy: boolean; onPublish: (note: string) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  return (
    <div className="relative">
      <button type="button" className="ed-btn ed-btn-primary" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Rocket size={15} />
        Publish
      </button>
      {open && (
        <form
          className="ed-pop right-0 w-[280px] p-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await onPublish(note)) {
              setOpen(false);
              setNote("");
            }
          }}
        >
          <label htmlFor="pub-note" className="ed-label">What changed? (optional)</label>
          <input id="pub-note" value={note} onChange={(e) => setNote(e.target.value)} className="ed-input" placeholder="New hero title" autoFocus maxLength={140} />
          <p className="my-2 text-[11.5px] leading-relaxed text-white/45">The page goes live on www.unidev.online in a few seconds. You can go back to any published version.</p>
          <button type="submit" className="ed-btn ed-btn-primary w-full justify-center" disabled={busy}>
            {busy ? "Publishing…" : "Publish now"}
          </button>
        </form>
      )}
    </div>
  );
}
