"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The studio's side of the AI (generation-plan.md, steps C and D): who the customer is, their AI key (kept in this
 * browser only, sent with each request and never stored by uniDev), the first generation streamed by
 * POST /api/studio/generate, chat edits streamed by POST /api/studio/edit (each one a new version), and undo through
 * POST /api/studio/restore.
 */
export type GenScreen = { id: string; title: string; html?: string };
export type GenState = "idle" | "running" | "done" | "error";
export type ChatLine = { role: "user" | "uni"; text: string; error?: boolean };
export type Initial = { projectId: string; n: number; appName: string; screens: GenScreen[] };
type Me = { signedIn: boolean; left: number } | null;
type Line = { type: string; [k: string]: unknown };

const KEY = "unidev-anthropic-key";
const MODEL = "unidev-studio-model";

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
  const [error, setError] = useState("");
  const [appName, setAppName] = useState(initial?.appName ?? "");
  const [screens, setScreens] = useState<GenScreen[]>(initial?.screens ?? []);
  const [projectId, setProjectId] = useState(initial?.projectId ?? "");
  // Versions this tab has shown, newest last: undo restores the one before the current one.
  const [trail, setTrail] = useState<number[]>(initial ? (initial.n > 1 ? [initial.n - 1, initial.n] : [initial.n]) : []);
  const [busy, setBusy] = useState(false);
  const [chat, setChat] = useState<ChatLine[]>([]);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    fetch("/api/studio/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { signedIn: false, left: 0 }))
      .then(setMe)
      .catch(() => setMe({ signedIn: false, left: 0 }));
    return () => abort.current?.abort();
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

  const generate = useCallback(async (idea: string, reference: string | null) => {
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
      const res = await fetch("/api/studio/generate", {
        method: "POST",
        headers: { "content-type": "application/json", "x-anthropic-key": apiKey.trim() },
        body: JSON.stringify({ idea, reference, model }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => null);
        return fail(j?.error ?? "Something went wrong. Try again.");
      }
      let finished = false;
      await readLines(res, (e) => {
        if (e.type === "step") setSteps((s) => [...s, e.text as string]);
        else if (e.type === "plan") {
          const plan = e.plan as { appName: string; screens: { id: string; title: string }[] };
          setAppName(plan.appName);
          setScreens(plan.screens.map((s) => ({ id: s.id, title: s.title })));
        } else if (e.type === "screen") {
          const sc = e.screen as { id: string; html: string };
          setScreens((list) => list.map((s) => (s.id === sc.id ? { ...s, html: sc.html } : s)));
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
    }
  }, [apiKey, model]);

  /** A chat message on a saved app: the AI changes the screens it concerns and a new version is saved. */
  const edit = useCallback(async (instruction: string) => {
    if (!projectId || busy) return;
    setBusy(true);
    setSteps([]);
    setChat((c) => [...c, { role: "user", text: instruction }]);
    const say = (text: string, err = false) => setChat((c) => [...c, { role: "uni", text, error: err }]);
    try {
      const res = await fetch("/api/studio/edit", {
        method: "POST",
        headers: { "content-type": "application/json", "x-anthropic-key": apiKey.trim() },
        body: JSON.stringify({ projectId, instruction, model }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => null);
        return say(j?.error ?? "Something went wrong. Try again.", true);
      }
      let finished = false;
      await readLines(res, (e) => {
        if (e.type === "step") setSteps((s) => [...s, e.text as string]);
        else if (e.type === "reply") say(e.text as string);
        else if (e.type === "screen") {
          const sc = e.screen as { id: string; html: string };
          setScreens((list) => list.map((s) => (s.id === sc.id ? { ...s, html: sc.html } : s)));
        } else if (e.type === "done") {
          finished = true;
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
      setSteps([]);
      setBusy(false);
    }
  }, [projectId, busy, apiKey, model]);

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
    me, apiKey, setApiKey, model, setModel, state, steps, error, appName, screens, projectId, generate,
    edit, undo, busy, chat, canUndo: Boolean(projectId) && trail.length > 1 && !busy,
  };
}
