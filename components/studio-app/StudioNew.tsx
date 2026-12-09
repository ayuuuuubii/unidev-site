"use client";

import { useEffect, useState } from "react";
import { readPrompt, readReference, type RefApp } from "./launch";
import { StudioShell } from "./StudioShell";

/** The studio as its own page: reads the idea and reference kept in this browser tab. */
export function StudioNew() {
  const [state, setState] = useState<{ prompt: string; ref: RefApp | null } | null>(null);
  useEffect(() => setState({ prompt: readPrompt() || "A new app", ref: readReference() }), []);
  return <div className="fixed inset-0">{state && <StudioShell prompt={state.prompt} refApp={state.ref} />}</div>;
}
