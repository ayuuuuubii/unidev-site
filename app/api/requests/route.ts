import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

// Stores custom project requests as JSON lines in ./data/requests.jsonl.
// Swap this for an email or CRM call before deploying to a host with a read-only disk.

const TYPES = new Set(["website", "app", "automation"]);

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

  const dir = join(process.cwd(), "data");
  await mkdir(dir, { recursive: true });
  await appendFile(join(dir, "requests.jsonl"), JSON.stringify(entry) + "\n", "utf8");

  return Response.json({ ok: true }, { status: 201 });
}
