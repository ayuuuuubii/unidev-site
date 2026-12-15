import "server-only";

/*
 * Google Gemini, called from the server only. The key is GEMINI_API_KEY in the environment (.env.local locally,
 * Vercel project settings in production); it never reaches the browser. GEMINI_MODEL picks the model and defaults to
 * Google's "latest Flash" alias, so the panel keeps working when Google ships a newer Flash model.
 */

export const geminiModel = () => process.env.GEMINI_MODEL?.trim() || "gemini-flash-latest";
export const hasGemini = () => Boolean(process.env.GEMINI_API_KEY?.trim());

export type Turn = { role: "user" | "model"; text: string };

/** Sends one conversation and returns the model's JSON answer, parsed. Throws a readable message on failure. */
export async function geminiJson<T>(system: string, turns: Turn[], schema: object): Promise<T> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error("Gemini is not set up yet: add GEMINI_API_KEY to the environment.");
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel())}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
      generationConfig: { responseMimeType: "application/json", responseSchema: schema, temperature: 0.4 },
    }),
    signal: AbortSignal.timeout(60_000),
  });
  const body = (await res.json().catch(() => null)) as {
    error?: { message?: string };
    candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  } | null;
  if (!res.ok) throw new Error(`Gemini answered ${res.status}: ${body?.error?.message ?? "no details"}`);
  const text = body?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error(`Gemini sent an empty answer (${body?.candidates?.[0]?.finishReason ?? "unknown reason"}).`);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("Gemini's answer could not be read. Try again.");
  }
}
