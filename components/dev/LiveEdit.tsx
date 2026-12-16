"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Bot, Image as ImageIcon, MousePointerClick, Paintbrush, Pencil, Type, Undo2, X } from "lucide-react";
import "./live-edit.css";

/**
 * Live edit (dev only, rendered by `next dev` from app/layout.tsx). Pick anything on any page, then:
 * - Text: change the words; the panel finds them in the code and rewrites the file.
 * - Style: change colour, size, spacing, radius…; saved as overrides in app/live-edit.css (or -phone.css).
 * - Image: swap a picture; the file goes to public/uploads and the code points to it.
 * - Ask AI: copy a precise prompt (page, element, files) for opencode, Codex or Claude Code.
 * Every save is a real file change: commit it like any other change. Backend: app/api/dev-edit/route.ts.
 */

type Mode = "text" | "style" | "image" | "ai";
type Undo = { file: string; before: string; label: string };
type Status = { kind: "ok" | "error" | "info"; text: string } | null;

const STYLE_FIELDS: { prop: string; label: string; type?: "color" }[] = [
  { prop: "color", label: "Text colour", type: "color" },
  { prop: "background-color", label: "Background", type: "color" },
  { prop: "font-size", label: "Font size" },
  { prop: "font-weight", label: "Font weight" },
  { prop: "line-height", label: "Line height" },
  { prop: "letter-spacing", label: "Letter spacing" },
  { prop: "text-align", label: "Text align" },
  { prop: "padding", label: "Padding" },
  { prop: "margin", label: "Margin" },
  { prop: "gap", label: "Gap" },
  { prop: "border-radius", label: "Radius" },
  { prop: "border", label: "Border" },
  { prop: "box-shadow", label: "Shadow" },
  { prop: "width", label: "Width" },
  { prop: "max-width", label: "Max width" },
  { prop: "height", label: "Height" },
  { prop: "opacity", label: "Opacity" },
  { prop: "display", label: "Display (none hides it)" },
];

async function api<T = Record<string, unknown>>(body: unknown): Promise<T & { error?: string }> {
  const r = await fetch("/api/dev-edit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json();
}

const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const isPanel = (el: Element | null) => !!el?.closest("[data-live-edit]");
const classesOf = (el: Element) => [...el.classList].filter((c) => /^[a-zA-Z_][\w-]*$/.test(c));

/** A CSS selector for the element: "similar" matches every element of the same kind, "only" matches just this one. */
function selectorFor(el: Element, only: boolean): string {
  const parts: string[] = [];
  let node: Element | null = el;
  let depth = 0;
  while (node && node !== document.body && depth < 5) {
    if (node.id && /^[a-zA-Z][\w-]*$/.test(node.id)) {
      parts.unshift(`#${node.id}`);
      break;
    }
    const cls = classesOf(node);
    let part = node.tagName.toLowerCase() + cls.map((c) => `.${CSS.escape(c)}`).join("");
    if (only && node.parentElement) {
      const same = [...node.parentElement.children].filter((c) => c.tagName === node!.tagName);
      if (same.length > 1) part += `:nth-of-type(${same.indexOf(node) + 1})`;
    }
    if (only || cls.length || node === el) parts.unshift(part);
    if (!only && cls.length && node !== el && parts.length >= 2) break;
    node = node.parentElement;
    depth++;
  }
  return parts.join(only ? " > " : " ");
}

function textCandidates(el: Element): string[] {
  const out: string[] = [];
  let node: Element | null = el;
  for (let i = 0; node && i < 4; i++, node = node.parentElement) {
    const label = clean(node.getAttribute("aria-label"));
    if (label) out.push(label);
    const t = clean((node as HTMLElement).innerText ?? node.textContent);
    if (t && t.length <= 500) out.push(t);
  }
  return [...new Set(out)];
}

/** The original path of an image, also when next/image serves it through /_next/image. */
function imageSrc(img: HTMLImageElement): string {
  try {
    const u = new URL(img.currentSrc || img.src, location.href);
    if (u.pathname.startsWith("/_next/image")) return u.searchParams.get("url") ?? u.pathname;
    return u.origin === location.origin ? u.pathname : u.href;
  } catch {
    return img.getAttribute("src") ?? "";
  }
}

/** Not shown inside the live editor (/editor and its canvas), which has its own tools. */
export function LiveEdit() {
  const path = usePathname();
  // Not over the apps themselves: the editor and Studio (its own board is the editing tool).
  if (path?.startsWith("/editor") || (path?.startsWith("/studio/") ?? false)) return null;
  return <LiveEditPanel />;
}

function LiveEditPanel() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("text");
  const [picking, setPicking] = useState(false);
  const [target, setTarget] = useState<Element | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [undo, setUndo] = useState<Undo[]>([]);
  const box = useRef<HTMLDivElement>(null);

  // Hover outline and click-to-pick while picking.
  useEffect(() => {
    if (!picking) return;
    const move = (e: MouseEvent) => {
      const el = e.target as Element;
      const b = box.current;
      if (!b || isPanel(el)) return;
      const r = el.getBoundingClientRect();
      Object.assign(b.style, { display: "block", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      b.dataset.tag = el.tagName.toLowerCase() + (classesOf(el)[0] ? `.${classesOf(el)[0]}` : "");
    };
    const click = (e: MouseEvent) => {
      const el = e.target as Element;
      if (isPanel(el)) return;
      e.preventDefault();
      e.stopPropagation();
      setTarget(el);
      setPicking(false);
      setStatus(null);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setPicking(false);
    document.addEventListener("mousemove", move, true);
    document.addEventListener("click", click, true);
    document.addEventListener("keydown", key);
    const b = box.current;
    return () => {
      document.removeEventListener("mousemove", move, true);
      document.removeEventListener("click", click, true);
      document.removeEventListener("keydown", key);
      if (b) b.style.display = "none";
    };
  }, [picking]);

  // Keep a soft outline on the picked element.
  useEffect(() => {
    if (!target) return;
    target.setAttribute("data-live-picked", "");
    return () => target.removeAttribute("data-live-picked");
  }, [target]);

  const pushUndo = (u: Undo) => setUndo((list) => [u, ...list].slice(0, 20));
  const undoLast = async () => {
    const [last, ...rest] = undo;
    if (!last) return;
    const r = await api({ action: "restore", file: last.file, before: last.before });
    if (r.error) return setStatus({ kind: "error", text: r.error });
    setUndo(rest);
    setStatus({ kind: "ok", text: `Undone: ${last.label}` });
  };

  const tabs: { id: Mode; label: string; Icon: typeof Type }[] = [
    { id: "text", label: "Text", Icon: Type },
    { id: "style", label: "Style", Icon: Paintbrush },
    { id: "image", label: "Image", Icon: ImageIcon },
    { id: "ai", label: "Ask AI", Icon: Bot },
  ];

  return (
    <>
      <div className="lve-box" ref={box} data-live-edit aria-hidden="true" />
      <div className="lve" data-live-edit>
        {open && (
          <section className="lve-panel" aria-label="Live edit">
            <header className="lve-head">
              <h2>Live edit</h2>
              <button type="button" className="lve-icon" onClick={undoLast} disabled={!undo.length} aria-label="Undo last change" title="Undo last change">
                <Undo2 size={16} />
              </button>
              <button type="button" className="lve-icon" onClick={() => setOpen(false)} aria-label="Close live edit">
                <X size={16} />
              </button>
            </header>

            <div className="lve-tabs" role="tablist">
              {tabs.map(({ id, label, Icon }) => (
                <button key={id} type="button" role="tab" aria-selected={mode === id} className={mode === id ? "on" : undefined} onClick={() => setMode(id)}>
                  <Icon size={15} /> {label}
                </button>
              ))}
            </div>

            <button type="button" className={`lve-pick${picking ? " on" : ""}`} onClick={() => setPicking((p) => !p)}>
              <MousePointerClick size={16} /> {picking ? "Click anything on the page… (Esc to stop)" : target ? "Pick another element" : "Pick an element"}
            </button>

            {target && (
              <p className="lve-target">
                Picked: <code>{target.tagName.toLowerCase() + classesOf(target).map((c) => `.${c}`).join("")}</code>
              </p>
            )}

            {target && mode === "text" && <TextTab key={`t-${targetKey(target)}`} target={target} onSaved={pushUndo} setStatus={setStatus} />}
            {target && mode === "style" && <StyleTab key={`s-${targetKey(target)}`} target={target} onSaved={pushUndo} setStatus={setStatus} />}
            {target && mode === "image" && <ImageTab key={`i-${targetKey(target)}`} target={target} onSaved={pushUndo} setStatus={setStatus} />}
            {target && mode === "ai" && <AiTab key={`a-${targetKey(target)}`} target={target} setStatus={setStatus} />}

            {status && <p className={`lve-status ${status.kind}`}>{status.text}</p>}
            <p className="lve-foot">Every save changes a real file. Commit it to put it live.</p>
          </section>
        )}
        <button type="button" className="lve-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <Pencil size={15} /> Edit page
        </button>
      </div>
    </>
  );
}

const keys = new WeakMap<Element, number>();
let nextKey = 1;
function targetKey(el: Element) {
  if (!keys.has(el)) keys.set(el, nextKey++);
  return keys.get(el);
}

type TabProps = { target: Element; onSaved: (u: Undo) => void; setStatus: (s: Status) => void };

function TextTab({ target, onSaved, setStatus }: TabProps) {
  const [found, setFound] = useState<{ text: string; file: string } | null>(null);
  const [value, setValue] = useState("");
  const [note, setNote] = useState("Looking for this text in the code…");

  useEffect(() => {
    let live = true;
    api<{ text?: string; file?: string; ambiguous?: string[]; missing?: boolean }>({ action: "locate", candidates: textCandidates(target) }).then((r) => {
      if (!live) return;
      if (r.text && r.file) {
        setFound({ text: r.text, file: r.file });
        setValue(r.text);
        setNote("");
      } else if (r.ambiguous) setNote(`This text is written in several places (${r.ambiguous.join(", ")}). Use Ask AI to say which one to change.`);
      else setNote("This text is not in the code. It may come from the database (products, prices) or be built from parts. Use Ask AI.");
    });
    return () => {
      live = false;
    };
  }, [target]);

  const save = async () => {
    if (!found || value === found.text) return;
    const r = await api<{ file?: string; before?: string }>({ action: "text", old: found.text, next: value });
    if (r.error || !r.file || r.before === undefined) return setStatus({ kind: "error", text: r.error ?? "Could not save." });
    onSaved({ file: r.file, before: r.before, label: "text change" });
    setFound({ text: value, file: r.file });
    setStatus({ kind: "ok", text: `Saved in ${r.file}. The page reloads by itself.` });
  };

  if (!found) return <p className="lve-note">{note}</p>;
  return (
    <div className="lve-form">
      <label className="lve-label" htmlFor="lve-text">
        Text <span>in {found.file}</span>
      </label>
      <textarea id="lve-text" rows={Math.min(8, Math.max(2, Math.ceil(value.length / 38)))} value={value} onChange={(e) => setValue(e.target.value)} />
      <button type="button" className="lve-save" onClick={save} disabled={value === found.text}>
        Save text
      </button>
    </div>
  );
}

function StyleTab({ target, onSaved, setStatus }: TabProps) {
  const [only, setOnly] = useState(false);
  const [phone, setPhone] = useState(false);
  const [vals, setVals] = useState<Record<string, string>>({});
  const selector = selectorFor(target, only);
  const count = (() => {
    try {
      return document.querySelectorAll(selector).length;
    } catch {
      return 0;
    }
  })();
  const computed = getComputedStyle(target);

  // Preview: apply the typed values to every matching element while editing.
  useEffect(() => {
    let els: HTMLElement[] = [];
    try {
      els = [...document.querySelectorAll<HTMLElement>(selector)];
    } catch {}
    const set = Object.entries(vals).filter(([, v]) => v !== "");
    for (const el of els) for (const [k, v] of set) el.style.setProperty(k, v, "important");
    return () => {
      for (const el of els) for (const [k] of set) el.style.removeProperty(k);
    };
  }, [selector, vals]);

  const save = async () => {
    const props = Object.fromEntries(Object.entries(vals).filter(([, v]) => v !== ""));
    if (!Object.keys(props).length) return setStatus({ kind: "info", text: "Change at least one value first." });
    const r = await api<{ file?: string; before?: string }>({ action: "style", selector, props, phone });
    if (r.error || !r.file) return setStatus({ kind: "error", text: r.error ?? "Could not save." });
    onSaved({ file: r.file, before: r.before ?? "", label: "style change" });
    setVals({}); // the saved CSS now gives the look; drop the preview so Undo shows the real result
    setStatus({ kind: "ok", text: `Saved in ${r.file} for ${count} element${count === 1 ? "" : "s"}.` });
  };

  const toHex = (c: string) => {
    const m = c.match(/\d+(\.\d+)?/g);
    if (!m || m.length < 3) return "#000000";
    return `#${m.slice(0, 3).map((n) => Math.round(+n).toString(16).padStart(2, "0")).join("")}`;
  };

  return (
    <div className="lve-form">
      <div className="lve-seg" role="radiogroup" aria-label="Apply to">
        <button type="button" role="radio" aria-checked={!only} className={!only ? "on" : undefined} onClick={() => setOnly(false)}>
          All similar
        </button>
        <button type="button" role="radio" aria-checked={only} className={only ? "on" : undefined} onClick={() => setOnly(true)}>
          Only this one
        </button>
      </div>
      <p className="lve-note">
        Changes {count} element{count === 1 ? "" : "s"}: <code>{selector}</code>
      </p>
      <label className="lve-check">
        <input type="checkbox" checked={phone} onChange={(e) => setPhone(e.target.checked)} /> Phones only (640px and less)
      </label>
      <div className="lve-grid">
        {STYLE_FIELDS.map(({ prop, label, type }) => (
          <label key={prop} className="lve-field">
            <span>{label}</span>
            <span className="lve-input">
              {type === "color" && <input type="color" aria-label={`${label} picker`} value={vals[prop] && vals[prop].startsWith("#") ? vals[prop] : toHex(computed.getPropertyValue(prop))} onChange={(e) => setVals((v) => ({ ...v, [prop]: e.target.value }))} />}
              <input type="text" placeholder={computed.getPropertyValue(prop)} value={vals[prop] ?? ""} onChange={(e) => setVals((v) => ({ ...v, [prop]: e.target.value }))} />
            </span>
          </label>
        ))}
      </div>
      <button type="button" className="lve-save" onClick={save}>
        Save style
      </button>
    </div>
  );
}

function ImageTab({ target, onSaved, setStatus }: TabProps) {
  const img = (target instanceof HTMLImageElement ? target : target.querySelector("img")) as HTMLImageElement | null;
  const [busy, setBusy] = useState(false);
  if (!img) return <p className="lve-note">Pick a picture (or something that contains one).</p>;
  const src = imageSrc(img);

  const pick = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      setBusy(true);
      const r = await api<{ file?: string; before?: string; src?: string }>({ action: "image", oldSrc: src, name: file.name, data: String(reader.result) });
      setBusy(false);
      if (r.error || !r.file || r.before === undefined) return setStatus({ kind: "error", text: r.error ?? "Could not save." });
      onSaved({ file: r.file, before: r.before, label: "image change" });
      setStatus({ kind: "ok", text: `New image saved as ${r.src} and used in ${r.file}.` });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="lve-form">
      <p className="lve-note">
        Current: <code>{src}</code>
      </p>
      <label className="lve-save lve-file">
        {busy ? "Saving…" : "Choose a new image"}
        <input type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml" onChange={(e) => pick(e.target.files?.[0])} disabled={busy} />
      </label>
      <p className="lve-note">Keep the same shape (for phone screens: 390 × 844) so the layout stays the same.</p>
    </div>
  );
}

function AiTab({ target, setStatus }: { target: Element; setStatus: (s: Status) => void }) {
  const [ask, setAsk] = useState("");
  const [files, setFiles] = useState<string[]>([]);

  useEffect(() => {
    let live = true;
    const words = [...classesOf(target), ...(target.parentElement ? classesOf(target.parentElement) : [])];
    const t = clean((target as HTMLElement).innerText).slice(0, 60);
    if (t.length > 3) words.push(t);
    api<{ files?: string[] }>({ action: "where", words }).then((r) => live && setFiles(r.files ?? []));
    return () => {
      live = false;
    };
  }, [target]);

  const copy = async () => {
    const text = clean((target as HTMLElement).innerText).slice(0, 200);
    const prompt = [
      `In the Next.js site in this folder, on the page ${location.pathname}:`,
      `Element: <${target.tagName.toLowerCase()}> with selector \`${selectorFor(target, true)}\`${text ? ` and text "${text}"` : ""}.`,
      files.length ? `It is probably in: ${files.join(", ")}.` : "",
      `Change: ${ask.trim() || "(describe the change)"}`,
      "Follow AGENTS.md. Keep text contrast at 4.5:1 or more, check at 1280px and 375px, and run tsc and eslint after.",
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(prompt);
      setStatus({ kind: "ok", text: "Prompt copied. Paste it in opencode, Codex or Claude Code." });
    } catch {
      setStatus({ kind: "error", text: "Could not copy. Select the text and copy it by hand." });
    }
  };

  return (
    <div className="lve-form">
      <label className="lve-label" htmlFor="lve-ask">
        What should change?
      </label>
      <textarea id="lve-ask" rows={3} placeholder="e.g. make this a 3-column grid and add a hover lift" value={ask} onChange={(e) => setAsk(e.target.value)} />
      {files.length > 0 && <p className="lve-note">Files: {files.join(", ")}</p>}
      <button type="button" className="lve-save" onClick={copy}>
        Copy prompt for AI
      </button>
    </div>
  );
}
