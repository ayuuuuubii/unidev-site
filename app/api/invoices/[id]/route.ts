import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { supabaseServer } from "@/lib/supabase/server";
import { LEGAL } from "@/lib/legal";
import { money, shortDate } from "@/lib/format";
import { COUNTRIES } from "@/lib/countries";

// The PDF invoice for one of the signed-in customer's paid orders, generated on the server from the order record.
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return new Response("Sign in to download your invoice.", { status: 401 });

  const { data: inv } = await supabase
    .from("invoices")
    .select("number,created_at,orders(number,status,subtotal_cents,tax_cents,total_cents,currency,billing,paid_at,order_items(title,version,price_cents))")
    .eq("id", id)
    .maybeSingle();
  if (!inv?.orders) return new Response("Invoice not found.", { status: 404 });
  const order = (Array.isArray(inv.orders) ? inv.orders[0] : inv.orders) as {
    number: number; status: string; subtotal_cents: number; tax_cents: number; total_cents: number; currency: string;
    billing: Record<string, unknown> | null; paid_at: string | null; order_items: { title: string; version: string; price_cents: number }[];
  };
  const b = order.billing ?? {};
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const country = COUNTRIES.find((c) => c.code === str(b.country))?.name ?? str(b.country);

  const pdf = await PDFDocument.create();
  pdf.setTitle(`Invoice ${inv.number}`);
  const page = pdf.addPage([595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.055, 0.055, 0.07);
  const grey = rgb(0.4, 0.4, 0.45);
  // Standard fonts only cover WinAnsi; anything else is replaced so a name never breaks the PDF.
  const safe = (s: string) => s.replace(/[^\x20-\x7E -ÿ]/g, "?");
  const text = (s: string, x: number, y: number, o: { size?: number; f?: typeof font; c?: typeof ink } = {}) =>
    page.drawText(safe(s), { x, y, size: o.size ?? 10, font: o.f ?? font, color: o.c ?? ink });
  const right = (s: string, x: number, y: number, f = font, size = 10) => text(s, x - f.widthOfTextAtSize(safe(s), size), y, { f, size });

  let y = 790;
  text("unidev.online", 50, y, { size: 20, f: bold });
  right("INVOICE", 545, y, bold, 20);
  y -= 34;
  text(`Invoice ${inv.number}`, 50, y, { f: bold });
  right(`Issued ${shortDate(inv.created_at)}`, 545, y);
  y -= 14;
  text(`Order #${order.number}`, 50, y, { c: grey });
  right(`Paid ${order.paid_at ? shortDate(order.paid_at) : "-"}`, 545, y);

  y -= 40;
  text("From", 50, y, { f: bold, c: grey, size: 9 });
  text("Billed to", 320, y, { f: bold, c: grey, size: 9 });
  y -= 16;
  const from = [LEGAL.legalName, LEGAL.country, LEGAL.email, "Sold through Polar Software, Inc. (merchant of record)"];
  const to = [str(b.name) || auth.user.email || "", str(b.company), str(b.address), country, str(b.vat_id) ? `VAT/Tax ID: ${str(b.vat_id)}` : "", auth.user.email ?? ""].filter(Boolean);
  for (let i = 0; i < Math.max(from.length, to.length); i++) {
    if (from[i]) text(from[i], 50, y, { size: 9.5 });
    if (to[i]) text(to[i], 320, y, { size: 9.5 });
    y -= 14;
  }

  y -= 24;
  page.drawRectangle({ x: 50, y: y - 6, width: 495, height: 22, color: rgb(0.96, 0.96, 0.945) });
  text("Item", 58, y, { f: bold, size: 9 });
  text("Version", 360, y, { f: bold, size: 9 });
  right("Amount", 537, y, bold, 9);
  y -= 26;
  for (const it of order.order_items) {
    text(it.title, 58, y);
    text(it.version, 360, y, { c: grey });
    right(money(it.price_cents, order.currency), 537, y);
    y -= 20;
  }
  y -= 6;
  page.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 0.6, color: rgb(0.85, 0.85, 0.82) });
  y -= 20;
  const sum = (label: string, v: string, f = font) => { text(label, 360, y, { f }); right(v, 537, y, f); y -= 18; };
  sum("Subtotal", money(order.subtotal_cents, order.currency));
  sum("Sales tax / VAT", order.tax_cents ? money(order.tax_cents, order.currency) : "$0");
  sum("Total paid", money(order.total_cents, order.currency), bold);
  if (order.status === "refunded") { y -= 6; text("This order was refunded.", 360, y, { f: bold, c: rgb(0.7, 0.14, 0.09) }); }

  text("One-time purchase. Licensed under the unidev.online Standard License: " + LEGAL.site + "/license", 50, 70, { size: 8.5, c: grey });
  text("Thank you for your purchase. Download your files any time at " + LEGAL.site + "/account/downloads", 50, 56, { size: 8.5, c: grey });

  const bytes = await pdf.save();
  return new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="unidev-invoice-${inv.number}.pdf"`, "Cache-Control": "private, no-store" },
  });
}
