"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HomePage } from "@/components/home/HomePage";
import { sanitizeDoc, type HomeDoc } from "@/components/home/doc";
import { STYLE_PROPS_SHOWN, type FromCanvas, type ToCanvas } from "./protocol";

/**
 * Runs inside the editor's iframe. Renders the document it is sent and turns the page into a canvas:
 * hover shows an outline, click selects (Figma-style frame, handles, name and size), double-click edits text in place.
 * Links, buttons and forms do nothing here. Talks to the editor with postMessage, same origin only.
 */
const BLUE = "#1a1aff";

export function CanvasHost() {
  const [doc, setDoc] = useState<HomeDoc | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const editing = useRef<HTMLElement | null>(null);
  // Typing in place changes the DOM behind React's back, so the page is re-mounted once the edit ends.
  const [nonce, setNonce] = useState(0);
  const remountOnDoc = useRef(false);

  const post = useCallback((m: FromCanvas) => window.parent?.postMessage({ src: "ued", ...m }, location.origin), []);
  const find = (key: string | null) => (key ? document.querySelector<HTMLElement>(`[data-ek="${CSS.escape(key)}"]`) : null);

  const describe = useCallback(
    (key: string, el: HTMLElement) => {
      const cs = getComputedStyle(el);
      const computed: Record<string, string> = {};
      for (const p of STYLE_PROPS_SHOWN) computed[p] = cs.getPropertyValue(p);
      post({ type: "select", key, kind: el.dataset.ekKind ?? "box", computed });
    },
    [post],
  );

  const select = useCallback(
    (key: string | null, scroll = false) => {
      setSelected(key);
      const el = find(key);
      if (key && el) {
        describe(key, el);
        if (scroll) el.scrollIntoView({ block: "center", behavior: "smooth" });
      } else post({ type: "select", key: null, kind: "", computed: {} });
    },
    [describe, post],
  );

  // Messages from the editor.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.src !== "ued") return;
      const m = e.data as ToCanvas;
      if (m.type === "doc") {
        setDoc(sanitizeDoc(m.doc));
        if (remountOnDoc.current) {
          remountOnDoc.current = false;
          setNonce((n) => n + 1);
        }
      }
      if (m.type === "select") select(m.key, m.scroll);
    };
    window.addEventListener("message", onMessage);
    post({ type: "ready" });
    return () => window.removeEventListener("message", onMessage);
  }, [post, select]);

  // After the page re-renders, refresh the selected element's styles (the panel shows them).
  useEffect(() => {
    const el = find(selected);
    if (selected && el && !editing.current) describe(selected, el);
  }, [doc, selected, describe]);

  // Keep the frames on their elements while scrolling, resizing and animating.
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      setTick((t) => (t + 1) % 1e6);
      raf = requestAnimationFrame(loop);
    };
    if (selected || hover) raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [selected, hover]);

  // Pointer and keyboard: the canvas behaviour.
  useEffect(() => {
    const target = (e: Event) => (e.target as HTMLElement | null)?.closest?.<HTMLElement>("[data-ek]") ?? null;
    const commitText = (cancel = false) => {
      const el = editing.current;
      if (!el) return;
      editing.current = null;
      el.contentEditable = "false";
      const key = el.dataset.ek!;
      remountOnDoc.current = true;
      if (!cancel) post({ type: "text", key, value: el.innerText.replace(/\n{3,}/g, "\n\n").replace(/ /g, " ") });
      else post({ type: "text", key, value: null });
    };
    const onClick = (e: MouseEvent) => {
      const el = target(e);
      if (editing.current && el === editing.current) return;
      e.preventDefault();
      e.stopPropagation();
      if (editing.current) commitText();
      // Alt-click selects the whole section.
      const pick = e.altKey ? el?.closest<HTMLElement>('[data-ek-kind="section"]') ?? el : el;
      select(pick?.dataset.ek ?? null);
    };
    const onDouble = (e: MouseEvent) => {
      const el = target(e);
      if (!el || el.dataset.ekKind !== "text") return;
      e.preventDefault();
      editing.current = el;
      el.contentEditable = "plaintext-only";
      el.focus();
      const range = document.createRange();
      range.selectNodeContents(el);
      getSelection()?.removeAllRanges();
      getSelection()?.addRange(range);
      post({ type: "editing", key: el.dataset.ek! });
    };
    const onMove = (e: MouseEvent) => setHover(target(e)?.dataset.ek ?? null);
    const onKey = (e: KeyboardEvent) => {
      if (editing.current) {
        if (e.key === "Escape") commitText(true);
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          commitText();
        }
        return;
      }
      if (e.key === "Escape") return select(null);
      if (e.metaKey || e.ctrlKey || e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        post({ type: "key", key: e.key.toLowerCase(), mod: e.metaKey || e.ctrlKey, shift: e.shiftKey });
      }
    };
    const onBlur = (e: FocusEvent) => {
      if (editing.current && e.target === editing.current) commitText();
    };
    const stop = (e: Event) => e.preventDefault();
    document.addEventListener("click", onClick, true);
    document.addEventListener("dblclick", onDouble, true);
    document.addEventListener("mousemove", onMove);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("focusout", onBlur, true);
    document.addEventListener("submit", stop, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("dblclick", onDouble, true);
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("focusout", onBlur, true);
      document.removeEventListener("submit", stop, true);
    };
  }, [post, select]);

  if (!doc) return <div style={{ minHeight: "100vh", background: "#1a10c8" }} />;
  return (
    <>
      <style>{`.home[data-editing] .h-sel{display:none}.home[data-editing] .h-rise{animation:none}.home[data-editing] [data-ek-kind="text"]{cursor:text}.home[data-editing] [contenteditable="plaintext-only"]{outline:none;caret-color:${BLUE}}html{scrollbar-width:thin}`}</style>
      <HomePage key={nonce} doc={doc} editing />
      {hover && hover !== selected && <Frame el={find(hover)} thin />}
      {selected && <Frame el={find(selected)} label={selected} />}
    </>
  );
}

/** The Figma-style frame drawn over an element. */
function Frame({ el, thin, label }: { el: HTMLElement | null; thin?: boolean; label?: string }) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  const box: React.CSSProperties = { position: "fixed", left: r.left, top: r.top, width: r.width, height: r.height, pointerEvents: "none", zIndex: 2147483000 };
  if (thin) return <div style={{ ...box, outline: `1px solid ${BLUE}`, outlineOffset: 0 }} />;
  const tag: React.CSSProperties = { position: "absolute", background: BLUE, color: "#fff", font: "500 11px/1.4 Inter, system-ui, sans-serif", padding: "2px 6px", borderRadius: 3, whiteSpace: "nowrap" };
  const h = (s: React.CSSProperties): React.CSSProperties => ({ position: "absolute", width: 8, height: 8, background: "#fff", border: `1.5px solid ${BLUE}`, ...s });
  return (
    <div style={{ ...box, outline: `1.5px solid ${BLUE}` }}>
      <span style={h({ left: -4, top: -4 })} />
      <span style={h({ right: -4, top: -4 })} />
      <span style={h({ left: -4, bottom: -4 })} />
      <span style={h({ right: -4, bottom: -4 })} />
      <span style={{ ...tag, left: -1.5, top: r.top > 24 ? -22 : r.height + 6 }}>{label}</span>
      <span style={{ ...tag, left: "50%", transform: "translateX(-50%)", top: r.height + 8 }}>
        {Math.round(r.width)} × {Math.round(r.height)}
      </span>
    </div>
  );
}
