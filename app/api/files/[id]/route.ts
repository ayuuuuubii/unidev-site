import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { zipLink } from "@/lib/files";

// /api/files/<productId>            → the product ZIP (through a ten-minute signed link)
// /api/files/<productId>?kind=figma → the product's Figma file
// Only for the signed-in owner; every request is logged in the downloads table.
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  const kind = req.nextUrl.searchParams.get("kind") === "figma" ? "figma" : "zip";
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.redirect(new URL(`/login?next=/account/downloads`, req.nextUrl.origin));

  const { data, error } = await supabase.rpc("claim_download", { p_product: id, p_kind: kind });
  const file = Array.isArray(data) ? data[0] : data;
  if (error || !file) return new NextResponse("You don't own this product, or it is no longer available.", { status: 403 });

  if (kind === "figma") {
    if (!file.figma_url) return new NextResponse("This product has no Figma file.", { status: 404 });
    return NextResponse.redirect(file.figma_url, 303);
  }
  if (!file.zip_storage_key) return new NextResponse("This file is being prepared. Please open a support ticket.", { status: 404 });
  return NextResponse.redirect(new URL(await zipLink(file.zip_storage_key), req.nextUrl.origin), 303);
}
