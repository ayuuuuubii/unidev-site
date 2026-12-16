"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { buildBrief, pickSkill, SKILLS, type BriefMode, type SkillId } from "./brief";
import "./studio-app.css";

const noop = () => () => {};

/**
 * "Brief my agent": a dialog (a bottom sheet on phones) that writes a task for the customer's own AI agent from the app,
 * the selected screen and element, and three short answers. LOOP picks the uniDev Skill by word rules; the customer can
 * change it and edit the brief before copying. Nothing here calls an AI or saves anything.
 */
export function BriefPanel({ open, onClose, appId, appName, screen, element }: {
  open: boolean;
  onClose: () => void;
  appId: string;
  appName: string;
  screen?: { id: string; title: string };
  element?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const origin = useSyncExternalStore(noop, () => location.origin, () => "");
  const [mode, setMode] = useState<BriefMode>("change");
  const [goal, setGoal] = useState("");
  const [keep, setKeep] = useState("");
  const [done, setDone] = useState("");
  const [chosen, setChosen] = useState<SkillId | null>(null);
  const [edited, setEdited] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const auto = pickSkill(goal, mode);
  const skill = chosen ?? auto;
  const text = edited ?? buildBrief({ appId, appName, studioUrl: `${origin}/studio/p/${appId}`, screen, element, goal, keep, done, mode, skill });
  // Any change to the answers rebuilds the brief; a hand edit is kept until then.
  const change = <T,>(set: (v: T) => void) => (v: T) => { set(v); setEdited(null); };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // The browser refused: select the brief so it can be copied by hand.
      setCopyFailed(true);
      const t = document.getElementById("st-brief-text") as HTMLTextAreaElement | null;
      t?.focus();
      t?.select();
    }
  };

  const field = "w-full rounded-xl border border-[#dcebe3] bg-[#f7fbf9] px-3 py-2 text-[14px] text-[#0F2A22] outline-none placeholder:text-[#8aa398] focus:border-[#0e7c61] focus:ring-2 focus:ring-[#0e7c61]/25";

  return (
    <dialog ref={dialog} aria-labelledby="st-brief-title" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} className="st-brief">
      {open && (
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="st-brief-title" className="text-[18px] font-bold tracking-[-0.02em] text-[#0F2A22]">Brief my agent</h2>
              <p className="mt-1 text-[13px] leading-[19px] text-[#5f7a6d]">
                LOOP writes a clear task for your own AI agent (Claude, Codex, Cursor…) connected to uniDev. Your agent does the work with your plan; uniDev uses no AI here.
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="flex size-9 shrink-0 items-center justify-center rounded-full text-[20px] text-[#2C4A3F] hover:bg-[#eef7f2]">×</button>
          </div>

          <p className="rounded-xl bg-[#eef7f2] px-3 py-2 text-[13px] text-[#2C4A3F]">
            <b className="text-[#0F2A22]">{appName || "Untitled app"}</b> · {screen ? <>screen <b className="text-[#0F2A22]">{screen.title}</b>{element ? <> › {element}</> : null}</> : "whole app (click a screen first to narrow it)"}
          </p>

          <div role="radiogroup" aria-label="What the agent may do" className="flex rounded-full border border-[#dcebe3] bg-[#eef7f2] p-1">
            {([["change", "Make the change"], ["review", "Review only"]] as const).map(([m, label]) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => change(setMode)(m)} className={`flex-1 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors ${mode === m ? "bg-[#0F2A22] text-white" : "text-[#2C4A3F] hover:text-[#0F2A22]"}`}>
                {label}
              </button>
            ))}
          </div>

          <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-[#0F2A22]">
            {mode === "review" ? "What should it check?" : "What should change?"}
            <textarea rows={2} value={goal} maxLength={600} onChange={(e) => change(setGoal)(e.target.value)} placeholder={mode === "review" ? "Check the checkout flow for missing steps" : "Make the order button bigger and add a delivery time"} className={`${field} resize-none`} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-[#0F2A22]">
            <span>Keep as it is <span className="font-normal text-[#5f7a6d]">(optional)</span></span>
            <input value={keep} maxLength={300} onChange={(e) => change(setKeep)(e.target.value)} placeholder="The colours, the logo and the tab bar" className={field} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-[#0F2A22]">
            <span>Done when <span className="font-normal text-[#5f7a6d]">(optional)</span></span>
            <input value={done} maxLength={300} onChange={(e) => change(setDone)(e.target.value)} placeholder="I can order in three taps on iPhone and Android" className={field} />
          </label>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="st-brief-skill" className="text-[13px] font-semibold text-[#0F2A22]">uniDev Skill <span className="font-normal text-[#5f7a6d]">(LOOP picked it from your words)</span></label>
            <select id="st-brief-skill" value={skill} onChange={(e) => change(setChosen)(e.target.value as SkillId)} className={field}>
              {SKILLS.map((s) => <option key={s.id} value={s.id}>{s.label}: {s.hint}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="st-brief-text" className="text-[13px] font-semibold text-[#0F2A22]">Your brief <span className="font-normal text-[#5f7a6d]">(you can edit it)</span></label>
            <textarea id="st-brief-text" rows={9} value={text} onChange={(e) => setEdited(e.target.value)} className={`${field} font-mono text-[12px] leading-[18px]`} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void copy()} disabled={!goal.trim() && edited === null} className="rounded-full bg-[#FF7A1A] px-5 py-2.5 text-[14px] font-bold text-[#2B1400] hover:bg-[#FF8F3D] disabled:cursor-not-allowed disabled:opacity-50">
              {copied ? "Copied" : "Copy brief"}
            </button>
            <span role="status" className="text-[12.5px] text-[#5f7a6d]">
              {copied ? "Paste it in your agent's chat." : copyFailed ? "Your browser blocked copying. The brief is selected: copy it by hand." : !goal.trim() && edited === null ? "Write what you want first." : ""}
            </span>
          </div>
          <p className="text-[12.5px] leading-[18px] text-[#5f7a6d]">
            Your agent needs the uniDev connector. Not connected yet? <Link href="/claude" target="_blank" className="font-semibold text-[#0e7c61] underline">Set it up in a minute</Link>.
            {mode === "change" ? " Every save is a new version here, and Undo brings back the one before." : " A review does not change your app."}
          </p>
        </div>
      )}
    </dialog>
  );
}
