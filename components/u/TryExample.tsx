"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { refById, setReference, type RefApp } from "../studio-app/launch";

/** Phones get a picture and two clear choices instead of a small scrolling phone inside the dialog. */
const NARROW = "(max-width: 700px)";
const onMedia = (cb: () => void) => { const m = window.matchMedia(NARROW); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
const useNarrow = () => useSyncExternalStore(onMedia, () => window.matchMedia(NARROW).matches, () => false);

/** The two examples a visitor can try before writing anything or signing up (ids from REF_APPS). */
const EXAMPLES = ["stride", "food"] as const;

/**
 * "Or try an example first": opens one of our real app demos in a phone, right on the home page. No account, no key
 * and no AI call. From there the visitor can make it the reference for their own app, or go back. Whatever they
 * already typed in the prompt box stays as it is.
 */
export function TryExample() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [app, setApp] = useState<RefApp | null>(null);
  const narrow = useNarrow();

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (app && !d.open) d.showModal();
    if (!app && d.open) d.close();
  }, [app]);

  const close = () => setApp(null);
  const use = () => {
    if (app) setReference(app);
    setApp(null);
    // Back to the prompt box, now showing the picked reference.
    window.setTimeout(() => document.getElementById("u-prompt")?.focus(), 60);
  };

  return (
    <>
      <p className="u-try">
        <span>Or try an example first:</span>
        {EXAMPLES.map((id) => {
          const a = refById(id);
          if (!a) return null;
          return (
            <button key={id} type="button" className="u-try-chip" onClick={() => setApp(a)} aria-haspopup="dialog">
              {a.name} <span className="u-try-kind">{a.kind.replace(/ app$/, "")}</span>
            </button>
          );
        })}
      </p>

      <dialog
        ref={dialog}
        className="u-try-dialog"
        aria-label={app ? `${app.name} example` : "Example app"}
        onClose={close}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      >
        {app && (
          <div className="u-try-body">
            <div className="u-try-head">
              <p className="u-try-label">Example · {app.kind}</p>
              <h2 className="u-try-title">{app.name}</h2>
              <p className="u-try-note">
                {narrow
                  ? "A real app we designed. Open the demo to try it full screen, or use it as the style for your own app."
                  : "A real app we designed. Tap around: it works like the finished app. Nothing here uses your AI or your account."}
              </p>
            </div>
            {narrow ? (
              // eslint-disable-next-line @next/next/no-img-element -- a small static preview, shown only on phones
              <img className="u-try-shot" src={`/previews/${app.slug}/1.webp`} alt={`${app.name}, a screen of the app`} />
            ) : (
              <div className="u-try-phone">
                <iframe src={`/apps/${app.id}/index.html`} title={`${app.name} live demo`} loading="lazy" />
              </div>
            )}
            <div className="u-try-actions">
              <button type="button" className="u-try-use" onClick={use}>Use as my reference<span className="sr-only">: {app.name}</span></button>
              <a className="u-try-open" href={`/apps/${app.id}/index.html`} target="_blank" rel="noopener">
                Open demo<span className="sr-only"> (opens in a new tab)</span>
              </a>
              <button type="button" className="u-try-back" onClick={close}>Back</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
