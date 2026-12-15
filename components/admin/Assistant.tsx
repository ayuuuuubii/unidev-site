"use client";

import { useRef, useState, useTransition } from "react";
import { Check, Loader2, Send, X } from "lucide-react";
import { apply, propose, type Change } from "@/app/admin/assistant/actions";

type Msg = { role: "user" | "model"; text: string; changes?: Change[]; done?: string };

const IDEAS = [
  "Make the text under the hero shorter",
  "Rewrite the footer line to talk about iPhone and Android",
  "Make the Pro plan blurb shorter and clearer",
  "Change the Max price to $29",
];

export function Assistant() {
  const [log, setLog] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const box = useRef<HTMLTextAreaElement>(null);

  const send = (value = text) => {
    const ask = value.trim();
    if (!ask || busy) return;
    const next: Msg[] = [...log, { role: "user", text: ask }];
    setLog(next);
    setText("");
    setError("");
    start(async () => {
      const res = await propose(next.map((m) => ({ role: m.role, text: m.text })));
      if (!res.ok) { setError(res.message); return; }
      setLog((l) => [...l, { role: "model", text: res.data.reply, changes: res.data.changes }]);
    });
  };

  const accept = (i: number) => {
    const m = log[i];
    if (!m.changes?.length || busy) return;
    const ask = [...log.slice(0, i)].reverse().find((x) => x.role === "user")?.text ?? "";
    setError("");
    start(async () => {
      const res = await apply(m.changes!, ask);
      if (!res.ok) { setError(res.message); return; }
      setLog((l) => l.map((x, j) => (j === i ? { ...x, done: res.data } : x)));
    });
  };

  const drop = (i: number) => setLog((l) => l.map((x, j) => (j === i ? { ...x, changes: [], done: "Discarded. Nothing was saved." } : x)));

  return (
    <div className="ad-ai">
      {log.length === 0 && (
        <section className="ad-card">
          <h2>What Gemini can change</h2>
          <p className="ad-muted">Every text on the home page (hero, story, moving sentence, tools, six apps, pricing, FAQ, footer) and your products (title, tagline, description, price, published, featured). The header, the design and the animations are in the code: change those with Gemini or Claude in the <code>unidev-website</code> folder.</p>
          <div className="ad-ai-chips">{IDEAS.map((t) => <button key={t} type="button" onClick={() => send(t)}>{t}</button>)}</div>
        </section>
      )}

      <div className="ad-ai-log" aria-live="polite">
        {log.map((m, i) => (
          <div key={i} className={`ad-ai-msg ${m.role === "user" ? "is-you" : "is-ai"}`}>
            {m.text}
            {m.role === "model" && !!m.changes?.length && !m.done && (
              <div className="ad-form" style={{ marginTop: 12 }}>
                {m.changes.map((c, k) => (
                  <div key={k} className="ad-ai-change">
                    <b>{c.label}</b>
                    <div className="ad-ai-diff"><span>Now</span><del>{c.from || "(empty)"}</del><span>New</span><ins>{c.to}</ins></div>
                  </div>
                ))}
                <div className="ad-actions">
                  <button type="button" className="mk-btn mk-btn-ink mk-btn-sm" disabled={busy} onClick={() => accept(i)}><Check aria-hidden="true" />Apply {m.changes.length === 1 ? "this change" : `${m.changes.length} changes`}</button>
                  <button type="button" className="mk-btn mk-btn-line mk-btn-sm" disabled={busy} onClick={() => drop(i)}><X aria-hidden="true" />Discard</button>
                </div>
              </div>
            )}
            {m.done && <p className="ad-ok" style={{ marginTop: 10 }}>{m.done}</p>}
          </div>
        ))}
        {busy && <div className="ad-ai-msg is-ai"><Loader2 className="ad-spin" aria-hidden="true" size={16} /> Gemini is working…</div>}
      </div>

      {error && <p className="ad-bad" role="alert">{error}</p>}

      <form className="ad-ai-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <textarea
          ref={box}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder="Example: badel l prix dial Pro l $18 o zid FAQ 3la refunds"
          aria-label="Your request to Gemini"
        />
        <div className="ad-actions">
          <span className="ad-muted">Enter to send · Shift+Enter for a new line</span>
          <span className="ad-spacer" />
          <button type="submit" className="mk-btn mk-btn-ink mk-btn-sm" disabled={busy || !text.trim()}><Send aria-hidden="true" />Send</button>
        </div>
      </form>
    </div>
  );
}
