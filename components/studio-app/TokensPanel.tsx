"use client";

import { useEffect, useState } from "react";

type Row = { n: number; note: string | null; author: string; created_at: string; tokens_in: number | null; tokens_out: number | null; tokens_source: "measured" | "estimated" | null };

export const fmtTokens = (n: number) => n.toLocaleString("en");

/**
 * What each version of the app cost in tokens: measured by the AI provider when it was made on the website with the
 * customer's key, estimated when the customer's own agent made it through the connector.
 */
export function TokensPanel({ projectId }: { projectId: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    fetch(`/api/studio/tokens/${projectId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { versions: Row[] }) => live && setRows(d.versions))
      .catch(() => live && setError(true));
    return () => { live = false; };
  }, [projectId]);

  if (error) return <p className="text-[13px] text-[#8a3b12]">Could not load the tokens. Try again.</p>;
  if (!rows) return <p className="text-[13px] text-[#4a6358]">Loading tokens…</p>;
  const counted = rows.filter((r) => r.tokens_in != null && r.tokens_out != null);
  const total = counted.reduce((n, r) => n + r.tokens_in! + r.tokens_out!, 0);
  return (
    <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto text-[13px] leading-snug">
      <div>
        <p className="font-semibold text-[#0F2A22]">Tokens</p>
        <p className="text-[12px] text-[#4a6358]">What each version cost your AI. Billed by your AI provider, not by uniDev.</p>
      </div>
      {counted.length > 0 && (
        <p className="rounded-xl bg-[#eef7f2] px-3 py-2 text-[#0F2A22]"><b>{fmtTokens(total)}</b> tokens for this app so far</p>
      )}
      <ul className="flex flex-col gap-2">
        {rows.map((r) => (
          <li key={r.n} className="flex flex-col gap-0.5 border-b border-[#eef3f0] pb-2 last:border-0">
            <span className="flex items-baseline justify-between gap-2">
              <span className="truncate font-semibold text-[#0F2A22]">Version {r.n}{r.note ? `: ${r.note}` : ""}</span>
            </span>
            {r.tokens_in != null && r.tokens_out != null ? (
              <span className="text-[12px] text-[#4a6358]">
                {r.tokens_source === "estimated" ? "About " : ""}<b className="text-[#0F2A22]">{fmtTokens(r.tokens_in + r.tokens_out)}</b> tokens · {fmtTokens(r.tokens_in)} in, {fmtTokens(r.tokens_out)} out{r.tokens_source === "estimated" ? " (estimated, made by your agent)" : ""}
              </span>
            ) : (
              <span className="text-[12px] text-[#7d958a]">{r.author === "customer" ? "No AI used" : "Not counted (made before token counting)"}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
