import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

// Custom project requests are emailed to CONTACT_TO_EMAIL through Resend (https://resend.com).
// Without RESEND_API_KEY, requests are written to ./data/requests.jsonl in local development only.
// In production a missing key returns an error, so a request is never silently lost.

const TYPES = new Set(["website", "app", "automation"]);
const TYPE_LABEL: Record<string, string> = { website: "Website", app: "Web app", automation: "Automation" };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "The request body isn't valid JSON." }, { status: 400 });
  }

  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const entry = {
    type: TYPES.has(String(body.type)) ? String(body.type) : "website",
    description: str(body.description, 4000),
    budget: str(body.budget, 40),
    name: str(body.name, 120),
    email: str(body.email, 200),
    receivedAt: new Date().toISOString(),
  };

  if (entry.description.length < 20) {
    return Response.json({ error: "The description needs at least 20 characters." }, { status: 422 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry.email)) {
    return Response.json({ error: "The email address isn't valid." }, { status: 422 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;

  if (apiKey && to) {
    const label = TYPE_LABEL[entry.type];
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || "uniDev requests <onboarding@resend.dev>",
        to: [to],
        reply_to: entry.email,
        subject: `New ${label.toLowerCase()} request from ${entry.name || entry.email}`,
        html: `<h2>New ${esc(label)} request</h2>
<p><b>Name:</b> ${esc(entry.name || "(not given)")}<br>
<b>Email:</b> ${esc(entry.email)}<br>
<b>Budget:</b> ${esc(entry.budget || "(not given)")}<br>
<b>Received:</b> ${esc(entry.receivedAt)}</p>
<p style="white-space:pre-wrap">${esc(entry.description)}</p>`,
        text: `New ${label} request\n\nName: ${entry.name}\nEmail: ${entry.email}\nBudget: ${entry.budget}\nReceived: ${entry.receivedAt}\n\n${entry.description}`,
      }),
    });
    if (!res.ok) {
      console.error("[requests] Resend error", res.status, await res.text().catch(() => ""));
      return Response.json({ error: "We couldn't send your request just now." }, { status: 502 });
    }
    return Response.json({ ok: true }, { status: 201 });
  }

  if (process.env.NODE_ENV !== "production") {
    const dir = join(process.cwd(), "data");
    await mkdir(dir, { recursive: true });
    await appendFile(join(dir, "requests.jsonl"), JSON.stringify(entry) + "\n", "utf8");
    return Response.json({ ok: true }, { status: 201 });
  }

  console.error("[requests] RESEND_API_KEY or CONTACT_TO_EMAIL is not set");
  return Response.json({ error: "Requests aren't available right now." }, { status: 503 });
}
