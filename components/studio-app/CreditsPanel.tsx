"use client";

import { useEffect, useState } from "react";

type Credit = { slug: string; title: string; author: string | null; license: string; attribution: string; url: string };
type Data = {
  code: "ready" | "edited" | null; n: number; credits: Credit[]; icons: { set: string; license: string; url: string } | null;
  fonts: { family: string; license: string; url: string }[];
  design: { archetype: string; mood: string; shape: string; elevation: string; density: string; motion: string } | null;
};

/**
 * The open-source parts the app uses (components, icons, fonts), read from its latest saved version each time the
 * panel opens, so it follows every generation, edit and undo. Export downloads the screens with these licences, and LOOP
 * designs can also be exported as a React Native (Expo) project.
 */
export function CreditsPanel({ projectId }: { projectId: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    fetch(`/api/studio/credits/${projectId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Data) => live && setData(d))
      .catch(() => live && setError(true));
    return () => { live = false; };
  }, [projectId]);

  if (error) return <p className="text-[13px] text-[#8a3b12]">Could not load the credits. Try again.</p>;
  if (!data) return <p className="text-[13px] text-[#4a6358]">Loading credits…</p>;
  const empty = !data.credits.length && !data.icons && !data.fonts.length;
  return (
    <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto text-[13px] leading-snug">
      <div>
        <p className="font-semibold text-[#0F2A22]">Credits and licences</p>
        <p className="text-[12px] text-[#4a6358]">Open-source resources from the uniDev library used in version {data.n}.</p>
      </div>
      {data.design && (
        <p className="rounded-xl bg-[#eef7f2] px-3 py-2 text-[12px] text-[#2C4A3F]">
          Design system: {data.design.archetype}, {data.design.mood}. {data.design.shape} corners, {data.design.elevation} elevation, {data.design.density} density.
        </p>
      )}
      {empty && <p className="text-[#4a6358]">This version uses no third-party library resources.</p>}
      {data.credits.length > 0 && (
        <section aria-label="Components">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#6b8a7d]">Components</p>
          <ul className="flex flex-col gap-1.5">
            {data.credits.map((c) => (
              <li key={c.slug}>
                <a href={`/library/r/${c.slug}`} target="_blank" rel="noreferrer" className="font-semibold text-[#0F2A22] underline-offset-2 hover:underline">{c.title}</a>
                <span className="text-[#4a6358]">{c.author ? ` by ${c.author}` : ""} · {c.license}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {data.icons && (
        <section aria-label="Icons">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#6b8a7d]">Icons</p>
          <a href={data.icons.url} target="_blank" rel="noreferrer" className="font-semibold text-[#0F2A22] hover:underline">{data.icons.set}</a>
          <span className="text-[#4a6358]"> · {data.icons.license}</span>
        </section>
      )}
      {data.fonts.length > 0 && (
        <section aria-label="Fonts">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#6b8a7d]">Fonts</p>
          <ul className="flex flex-col gap-1">
            {data.fonts.map((f) => (
              <li key={f.family}><a href={f.url} target="_blank" rel="noreferrer" className="font-semibold text-[#0F2A22] hover:underline">{f.family}</a><span className="text-[#4a6358]"> · {f.license}</span></li>
            ))}
          </ul>
        </section>
      )}
      <a href={`/api/studio/export/${projectId}`} download className="mt-1 flex items-center justify-center gap-2 rounded-full bg-[#0F2A22] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#1d4436]">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14" /></svg>
        Export screens with licences (.zip)
      </a>
      {data.code && (
        <div className="flex flex-col gap-1">
          <a href={`/api/studio/export/${projectId}?format=expo`} download className="flex items-center justify-center gap-2 rounded-full border border-[#0F2A22] px-4 py-2 text-[13px] font-semibold text-[#0F2A22] hover:bg-[#eef7f2]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m8 7-5 5 5 5M16 7l5 5-5 5" /></svg>
            Export code: React Native (Expo)
          </a>
          <p className="text-center text-[11.5px] text-[#4a6358]">
            {data.code === "edited" ? "The code follows the design as LOOP made it. Your later edits are in the screens export." : "A real app project: run it with npm install, then npx expo start."}
          </p>
        </div>
      )}
    </div>
  );
}
