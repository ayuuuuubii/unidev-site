"use client";

import { useEffect, useState, type ReactNode } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

/**
 * Shows `signedOut` (Sign in / Get started) or `signedIn` (My account / Open Studio) from the Supabase session
 * stored in this browser. The page itself is cached for everyone, so the choice is made here; until the session is
 * read (a few ms, no network) the slot keeps its size but shows nothing, so neither set flashes.
 */
export function AuthSwitch({ signedOut, signedIn }: { signedOut: ReactNode; signedIn: ReactNode }) {
  const [state, setState] = useState<"unknown" | "in" | "out">("unknown");
  useEffect(() => {
    const db = supabaseBrowser();
    let live = true;
    db.auth.getSession().then(({ data }) => live && setState(data.session ? "in" : "out")).catch(() => live && setState("out"));
    const { data: sub } = db.auth.onAuthStateChange((_e, session) => setState(session ? "in" : "out"));
    return () => { live = false; sub.subscription.unsubscribe(); };
  }, []);
  if (state === "unknown") return <div aria-hidden="true" className="invisible flex items-center gap-2">{signedOut}</div>;
  return <div className="flex items-center gap-2">{state === "in" ? signedIn : signedOut}</div>;
}
