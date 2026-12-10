"use client";

import { useHydrated } from "@/lib/use-browser";
import { readPrompt, readReference } from "./launch";
import { StudioShell } from "./StudioShell";

/** The studio as its own page: reads the idea and reference kept in this browser tab. */
export function StudioNew() {
  // The idea and reference live in this tab's sessionStorage, so the studio renders once the page runs in the browser.
  const hydrated = useHydrated();
  return <div className="fixed inset-0">{hydrated && <StudioShell prompt={readPrompt() || "A new app"} refApp={readReference()} />}</div>;
}
