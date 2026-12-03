import Link from "next/link";
import { Download, Sparkles } from "lucide-react";
import { FigmaIcon } from "@/components/market/FigmaIcon";
import type { Format } from "@/lib/market";

/**
 * Everything a customer can do with a product they own, side by side: download the code,
 * open the Figma file (when the product has one), and use it with their own Claude.
 */
export function GetFiles({ id, slug, formats, size = "sm" }: { id: string; slug: string; formats: Format[]; size?: "sm" | "md" }) {
  const s = size === "sm" ? " mk-btn-sm" : "";
  return (
    <div className="mk-getfiles">
      {formats.includes("zip") && <a className={`mk-btn mk-btn-lime${s}`} href={`/api/files/${id}`}><Download aria-hidden="true" /> Download ZIP</a>}
      {formats.includes("figma") && <a className={`mk-btn mk-btn-ink${s}`} href={`/api/files/${id}?kind=figma`} target="_blank" rel="noreferrer"><FigmaIcon aria-hidden="true" /> Open in Figma</a>}
      <Link className={`mk-btn mk-btn-line${s}`} href={`/account/claude?design=${encodeURIComponent(slug)}`}><Sparkles aria-hidden="true" /> Use with Claude</Link>
    </div>
  );
}
