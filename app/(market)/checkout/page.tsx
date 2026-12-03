import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/market/CheckoutForm";
import { cartProducts } from "@/lib/cart-products";
import { currentUser, supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <>
      <header className="mk-page-head">
        <div className="mk-wrap">
          <nav className="mk-steps" aria-label="Checkout steps">
            <span>1. Cart</span><span aria-current="step">2. Details</span><span>3. Payment</span><span>4. Download</span>
          </nav>
          <h1 className="mk-h1" style={{ fontSize: "clamp(36px, 4vw, 56px)" }}>Checkout</h1>
        </div>
      </header>
      <div className="mk-wrap">
        <Suspense fallback={<div className="mk-skel" aria-busy="true" />}>
          <Checkout />
        </Suspense>
      </div>
    </>
  );
}

async function Checkout() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/checkout");
  const supabase = await supabaseServer();
  const [products, profile, owned] = await Promise.all([
    cartProducts(),
    supabase.from("profiles").select("full_name,company,country,address,vat_id").eq("id", user.id).maybeSingle(),
    supabase.from("entitlements").select("product_id").eq("status", "active"),
  ]);
  return (
    <CheckoutForm
      products={products}
      email={user.email ?? ""}
      profile={profile.data ?? { full_name: (user.user_metadata?.full_name as string) ?? null, company: null, country: null, address: null, vat_id: null }}
      owned={(owned.data ?? []).map((r) => r.product_id as string)}
    />
  );
}
