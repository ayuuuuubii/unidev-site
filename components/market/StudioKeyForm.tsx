"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { STUDIO_KEY_RE, STUDIO_KEY_STORAGE, STUDIO_MODEL_STORAGE, STUDIO_MODELS } from "@/lib/studio/limits";

const read = (name: string, fallback: string) => {
  try { return localStorage.getItem(name) ?? fallback; } catch { return fallback; }
};

/** Account settings: the customer's own Claude key and model for Studio. Saved in this browser only, so drawn in the browser. */
export const StudioKeyForm = dynamic(() => Promise.resolve(KeyForm), { ssr: false, loading: () => <div style={{ minHeight: 180 }} aria-busy="true" /> });

function KeyForm() {
  const [key, setKey] = useState(() => read(STUDIO_KEY_STORAGE, ""));
  const [model, setModel] = useState(() => read(STUDIO_MODEL_STORAGE, STUDIO_MODELS[0].id));
  const [saved, setSaved] = useState<"" | "saved" | "removed">("");

  const bad = !!key.trim() && !STUDIO_KEY_RE.test(key.trim());
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (bad) return;
    try {
      if (key.trim()) localStorage.setItem(STUDIO_KEY_STORAGE, key.trim());
      else localStorage.removeItem(STUDIO_KEY_STORAGE);
      localStorage.setItem(STUDIO_MODEL_STORAGE, model);
      setSaved(key.trim() ? "saved" : "removed");
    } catch {}
  };

  return (
    <form onSubmit={save} className="mk-form">
      <div className="mk-form-2">
        <div className="mk-field">
          <label htmlFor="studio_key">Anthropic API key <small>(optional)</small></label>
          <input className="mk-input" id="studio_key" type="password" autoComplete="off" spellCheck={false} value={key} placeholder="sk-ant-…" aria-invalid={bad} aria-describedby="studio_key_note" onChange={(e) => { setKey(e.target.value); setSaved(""); }} />
        </div>
        <div className="mk-field">
          <label htmlFor="studio_model">Model</label>
          <select className="mk-input" id="studio_model" value={model} onChange={(e) => { setModel(e.target.value); setSaved(""); }}>
            {STUDIO_MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </div>
      </div>
      {bad && <p role="alert" style={{ color: "#8a3a00" }}>This doesn&rsquo;t look like an Anthropic key. It starts with sk-ant-.</p>}
      <p id="studio_key_note" style={{ color: "var(--mk-ink-2)" }}>
        Your first 2 Studio apps are free without a key. Add your key to edit your apps and for more detailed designs, billed to your Anthropic account.
        The key stays in this browser; uniDev never stores it.{" "}
        <a className="mk-link" href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer">Create a key</a>
      </p>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <button type="submit" className="mk-btn mk-btn-ink" disabled={bad}>Save</button>
        {saved && <span role="status" style={{ color: "var(--mk-ink-2)" }}>{saved === "saved" ? "Saved in this browser." : "Key removed from this browser."}</span>}
      </div>
    </form>
  );
}
