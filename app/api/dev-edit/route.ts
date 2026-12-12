/**
 * Dev-only backend for the Live edit panel. The code lives in lib/dev/live-edit.ts and is only loaded while developing:
 * in production this route answers 404 without loading anything that touches the file system.
 */
export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });
  const { POST: handle } = await import("@/lib/dev/live-edit");
  return handle(request);
}

export function GET() {
  return new Response("Not found", { status: 404 });
}
