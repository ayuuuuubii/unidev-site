"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { STUDIO_KEY_STORAGE, STUDIO_MODEL_STORAGE } from "@/lib/studio/limits";
import type { Attachment } from "./launch";

/**
 * The studio's side of the AI (generation-plan.md, steps C and D): who the customer is, their AI key (kept in this
 * browser only, sent with each request and never stored by uniDev), the first generation streamed by
 * POST /api/studio/generate, chat edits streamed by POST /api/studio/edit (each one a new version), and undo through
 * POST /api/studio/restore.
 */
/** A screen on the board. `draft` is the HTML as the AI writes it (live); `working` marks a screen being changed. */
export type GenScreen = { id: string; title: string; html?: string; draft?: string; working?: boolean };
/** What the customer selected on the board for their next request. */
export type Target = { screenId: string; element?: { path: string; label: string; tag: string; html: string } };
export type GenState = "idle" | "running" | "done" | "error";
export type ChatLine = { role: "user" | "uni"; text: string; error?: boolean };
export type Initial = { projectId: string; n: number; appName: string; screens: GenScreen[]; shareId?: string | null };
type Me = { signedIn: boolean; left: number; pro?: boolean; site?: boolean } | null;
type Line = { type: string; [k: string]: unknown };

const KEY = STUDIO_KEY_STORAGE;
const MODEL = STUDIO_MODEL_STORAGE;

function stored(name: string, fallback: string) {
  try {
    return (typeof window !== "undefined" && localStorage.getItem(name)) || fallback;
  } catch {
    return fallback;
  }
}

/** Reads an NDJSON response line by line. */
async function readLines(res: Response, on: (e: Line) => void) {
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line) on(JSON.parse(line));
    }
  }
}

export function useGeneration(initial?: Initial) {
  const [me, setMe] = useState<Me>(null);
  // Read from this browser on first render. The key form only shows once /api/studio/me has answered, so the
  // server render never shows these values and there is no hydration mismatch.
  const [apiKey, setApiKeyState] = useState(() => stored(KEY, ""));
  const [model, setModelState] = useState(() => stored(MODEL, "claude-sonnet-5-5"));
  const [state, setState] = useState<GenState>(initial ? "done" : "idle");
  const [steps, setSteps] = useState<string[]>([]);
  const [usage, setUsage] = useState<{ input: number; output: number } | null>(null);
  const [error, setError] = useState("");
  const [appName, setAppName] = useState(initial?.appName ?? "");
  const [screens, setScreens] = useState<GenScreen[]>(initial?.screens ?? []);
  const [projectId, setProjectId] = useState(initial?.projectId ?? "");
  // Versions this tab has shown, newest last: undo restores the one before the current one.
  const [trail, setTrail] = useState<number[]>(initial ? (initial.n > 1 ? [initial.n - 1, initial.n] : [initial.n]) : []);
  const [busy, setBusy] = useState(false);
  const [chat, setChat] = useState<ChatLine[]>([]);
  const abort = useRef<AbortController | null>(null);
  // Live board: streamed HTML per screen, shown a few times a second.
  const drafts = useRef(new Map<string, string>());
  const flushT = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onChunk = useCallback((id: string, text: string) => {
    drafts.current.set(id, (drafts.current.get(id) ?? "") + text);
    if (flushT.current) return;
    flushT.current = setTimeout(() => {
      flushT.current = null;
      setScreens((list) => list.map((s) => (drafts.current.has(s.id) ? { ...s, draft: drafts.current.get(s.id) } : s)));
    }, 600);
  }, []);
  const onFinal = useCallback((id: string, html: string) => {
    drafts.current.delete(id);
    setScreens((list) => list.map((s) => (s.id === id ? { id: s.id, title: s.title, html } : s)));
  }, []);
  const stopLive = useCallback(() => {
    drafts.current.clear();
    if (flushT.current) clearTimeout(flushT.current);
    flushT.current = null;
  }, []);

  useEffect(() => {
    fetch("/api/studio/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { signedIn: false, left: 0 }))
      .then(setMe)
      .catch(() => setMe({ signedIn: false, left: 0 }));
    // The key and model are set in Account settings, maybe in another tab: read them again when the customer comes back.
    const reread = () => {
      setApiKeyState(stored(KEY, ""));
      setModelState(stored(MODEL, "claude-sonnet-5-5"));
    };
    window.addEventListener("focus", reread);
    window.addEventListener("storage", reread);
    return () => {
      abort.current?.abort();
      window.removeEventListener("focus", reread);
      window.removeEventListener("storage", reread);
    };
  }, []);

  const setApiKey = useCallback((k: string) => {
    setApiKeyState(k);
    try {
      if (k) localStorage.setItem(KEY, k);
      else localStorage.removeItem(KEY);
    } catch {}
  }, []);
  const setModel = useCallback((m: string) => {
    setModelState(m);
    try { localStorage.setItem(MODEL, m); } catch {}
  }, []);

  const generate = useCallback(async (idea: string, reference: string | null, attachment: Attachment | null = null, website: string | null = null) => {
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setState("running");
    setSteps([]);
    setError("");
    setScreens([]);
    setProjectId("");
    const fail = (m: string) => { setError(m); setState("error"); };
    try {
      // No key: the free generation runs on uniDev's LOOP engine. A key: the customer's own Claude.
      const key = apiKey.trim();
      const res = await fetch("/api/studio/generate", {
        method: "POST",
        headers: { "content-type": "application/json", ...(key ? { "x-anthropic-key": key } : {}) },
        body: JSON.stringify({ idea, reference, model, attachment: attachment ? { data: attachment.data, mediaType: attachment.mediaType, kind: attachment.kind } : null, ...(website ? { website } : {}) }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => null);
        return fail(j?.error ?? "Something went wrong. Try again.");
      }
      let finished = false;
      await readLines(res, (e) => {
        if (e.type === "step") setSteps((s) => [...s, e.text as string]);
        else if (e.type === "usage") {
          const u = e.usage as { input: number; output: number };
          setUsage(u);
        }
        else if (e.type === "plan") {
          const plan = e.plan as { appName: string; screens: { id: string; title: string }[] };
          setAppName(plan.appName);
          setScreens(plan.screens.map((s) => ({ id: s.id, title: s.title })));
        } else if (e.type === "chunk") onChunk(e.id as string, e.text as string);
        else if (e.type === "screen") {
          const sc = e.screen as { id: string; html: string };
          onFinal(sc.id, sc.html);
        } else if (e.type === "done") {
          finished = true;
          const id = e.projectId as string;
          setProjectId(id);
          setTrail([1]);
          setState("done");
          setMe((m) => (m ? { ...m, left: Math.max(0, m.left - 1) } : m));
          // The app is saved: give it its own address, so a reload or a shared tab opens it again.
          try { history.replaceState(history.state, "", `/studio/p/${id}`); } catch {}
        } else if (e.type === "error") {
          finished = true;
          fail(e.message as string);
        }
      });
      if (!finished) fail("The connection was cut before your app was finished. Try again.");
    } catch (err) {
      if ((err as Error).name !== "AbortError") fail("Could not reach uniDev. Check your connection and try again.");
    } finally {
      stopLive();
    }
  }, [apiKey, model, onChunk, onFinal, stopLive]);

  /** A chat message on a saved app: the AI changes the screens it concerns and a new version is saved. */
  const edit = useCallback(async (instruction: string, target?: Target, targetLabel?: string) => {
    if (!projectId || busy) return;
    setBusy(true);
    setSteps([]);
    setChat((c) => [...c, { role: "user", text: targetLabel ? `${targetLabel}: ${instruction}` : instruction }]);
    // If the change fails, the board goes back to how it was (added pages and drafts disappear).
    const before = screens;
    let ok = false;
    const say = (text: string, err = false) => setChat((c) => [...c, { role: "uni", text, error: err }]);
    try {
      const res = await fetch("/api/studio/edit", {
        method: "POST",
        headers: { "content-type": "application/json", "x-anthropic-key": apiKey.trim() },
        body: JSON.stringify({ projectId, instruction, model, target }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => null);
        return say(j?.error ?? "Something went wrong. Try again.", true);
      }
      let finished = false;
      await readLines(res, (e) => {
        if (e.type === "step") setSteps((s) => [...s, e.text as string]);
        else if (e.type === "usage") {
          const u = e.usage as { input: number; output: number };
          say(`This change used ${(u.input + u.output).toLocaleString("en")} tokens (${u.input.toLocaleString("en")} in, ${u.output.toLocaleString("en")} out), billed by your AI provider.`);
        }
        else if (e.type === "reply") say(e.text as string);
        else if (e.type === "screens") {
          const next = e.screens as { id: string; title: string }[];
          setScreens((list) => next.map((n) => list.find((s) => s.id === n.id) ?? { id: n.id, title: n.title, working: true }));
        } else if (e.type === "working") {
          const ids = new Set(e.ids as string[]);
          setScreens((list) => list.map((s) => (ids.has(s.id) ? { ...s, working: true } : s)));
        } else if (e.type === "chunk") onChunk(e.id as string, e.text as string);
        else if (e.type === "screen") {
          const sc = e.screen as { id: string; html: string };
          onFinal(sc.id, sc.html);
        } else if (e.type === "done") {
          finished = true;
          ok = true;
          const n = e.n as number;
          setTrail((t) => (t.at(-1) === n ? t : [...t, n]));
        } else if (e.type === "error") {
          finished = true;
          say(e.message as string, true);
        }
      });
      if (!finished) say("The connection was cut before the change was saved. Try again.", true);
    } catch {
      say("Could not reach uniDev. Check your connection and try again.", true);
    } finally {
      stopLive();
      if (!ok) setScreens(before);
      else setScreens((list) => list.map((s) => (s.working || s.draft ? { id: s.id, title: s.title, html: s.html } : s)));
      setSteps([]);
      setBusy(false);
    }
  }, [projectId, busy, apiKey, model, screens, onChunk, onFinal, stopLive]);

  /** Undo: brings back the version before the current one, saved as a new version (nothing is lost). */
  const undo = useCallback(async () => {
    const target = trail.at(-2);
    if (!projectId || busy || target === undefined) return;
    setBusy(true);
    try {
      const res = await fetch("/api/studio/restore", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ projectId, n: target }) });
      const j = await res.json().catch(() => null);
      if (!res.ok || !j?.doc) {
        setChat((c) => [...c, { role: "uni", text: j?.error ?? "Could not undo. Try again.", error: true }]);
        return;
      }
      setScreens(j.doc.screens);
      setAppName(j.doc.plan.appName);
      setTrail((t) => [...t.slice(0, -2), j.n]);
      setChat((c) => [...c, { role: "uni", text: "Undone: your screens are back to how they were." }]);
    } catch {
      setChat((c) => [...c, { role: "uni", text: "Could not reach uniDev. Try again.", error: true }]);
    } finally {
      setBusy(false);
    }
  }, [projectId, busy, trail]);

  return {
    me, apiKey, setApiKey, model, setModel, state, steps, usage, error, appName, screens, projectId, generate,
    edit, undo, busy, chat, shareId: initial?.shareId ?? null, canUndo: Boolean(projectId) && trail.length > 1 && !busy,
  };
}
