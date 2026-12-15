"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

/** The phone menu: a full-width sheet under the header with the main links. Closes when a link is picked and on Escape. */
export function UMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  return (
    <div className="md:hidden">
      <button type="button" className="u-menu-btn" aria-expanded={open} aria-controls="u-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
        {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
      </button>
      {open && (
        <nav id="u-menu" aria-label="Menu" className="u-menu">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="u-menu-link u-display" onClick={() => setOpen(false)}>{l.label}</Link>
          ))}
          <Link href="/login" className="u-menu-link u-menu-small" onClick={() => setOpen(false)}>Sign in</Link>
        </nav>
      )}
    </div>
  );
}
