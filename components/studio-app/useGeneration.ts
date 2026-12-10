"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The studio's side of a generation (generation-plan.md, step C): who the customer is, their AI key (kept in this
 * browser only, sent with each generation and never stored by uniDev), and the progress streamed by
 * POST /api/studio/generate as NDJSON.
 */
export type GenScreen = { id: string; title: string; html?: string };
export type GenState = "idle" | "running" | "done" | "error";
type Me = { signedIn: boolean; left: number } | null;

const KEY = "unidev-anthropic-key";
const MODEL = "unidev-studio-model";

function stored(name: string, fallback: string) {
  try {
    return (typeof window !== "undefined" && localStorage.getItem(name)) || fallback;
  } catch {
    return fallback;
  }
}

export function useGeneration() {
  const [me, setMe] = useState<Me>(null);
  // Read from this browser on first render. The key form only shows once /api/studio/me has answered, so the
  // server render never shows these values and there is no hydration mismatch.
  const [apiKey, setApiKeyState] = useState(() => stored(KEY, ""));
  const [model, setModelState] = useState(() => stored(MODEL, "claude-sonnet-5-5"));
  const [state, setState] = useState<GenState>("idle");
  const [steps, setSteps] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [appName, setAppName] = useState("");
  const [screens, setScreens] = useState<GenScreen[]>([]);
  const [projectId, setProjectId] = useState("");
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
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "";
      let finished = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const e = JSON.parse(line);
          if (e.type === "step") setSteps((s) => [...s, e.text]);
          else if (e.type === "plan") {
            setAppName(e.plan.appName);
            setScreens(e.plan.screens.map((s: { id: string; title: string }) => ({ id: s.id, title: s.title })));
          } else if (e.type === "screen") {
            setScreens((list) => list.map((s) => (s.id === e.screen.id ? { ...s, html: e.screen.html } : s)));
          } else if (e.type === "done") {
            finished = true;
            setProjectId(e.projectId);
            setState("done");
            setMe((m) => (m ? { ...m, left: Math.max(0, m.left - 1) } : m));
          } else if (e.type === "error") {
            finished = true;
            fail(e.message);
          }
        }
      }
      if (!finished) fail("The connection was cut before your app was finished. Try again.");
    } catch (err) {
      if ((err as Error).name !== "AbortError") fail("Could not reach uniDev. Check your connection and try again.");
    }
  }, [apiKey, model]);

  return { me, apiKey, setApiKey, model, setModel, state, steps, error, appName, screens, projectId, generate };
}
