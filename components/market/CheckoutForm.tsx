"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { AlertCircle, ArrowRight, Lock } from "lucide-react";
import { CartLines, useCartItems, type CartProduct } from "@/components/market/CartView";
import { startCheckout, type CheckoutResult } from "@/app/(market)/checkout/actions";
import { COUNTRIES } from "@/lib/countries";
import { money } from "@/lib/format";

type Profile = { full_name: string | null; company: string | null; country: string | null; address: string | null; vat_id: string | null };

export function CheckoutForm({ products, profile, email, owned }: { products: CartProduct[]; profile: Profile; email: string; owned: string[] }) {
  const { items: all } = useCartItems(products);
  const ownedSet = new Set(owned);
  const items = all.filter((p) => !ownedSet.has(p.id));
  const already = all.filter((p) => ownedSet.has(p.id));
  const total = items.reduce((n, p) => n + p.price_cents, 0);
  const [state, action, pending] = useActionState<CheckoutResult | null, FormData>(startCheckout, null);

  useEffect(() => {
    if (state?.ok) window.location.assign(state.redirect);
  }, [state]);

  if (all.length === 0) {
    return (
      <div className="mk-empty">
        <h3>Your cart is empty</h3>
        <p>Add something to your cart first.</p>
        <Link className="mk-btn mk-btn-ink" href="/templates">Explore templates</Link>
      </div>
    );
  }

  return (
    <form action={action} className="mk-cart">
      <div style={{ display: "grid", gap: 20 }}>
        <section className="mk-box" aria-labelledby="billing-title">
          <div className="mk-box-head">
            <h2 id="billing-title">Billing details</h2>
            <span style={{ color: "var(--mk-ink-3)", fontSize: 14 }}>{email}</span>
          </div>
          <div className="mk-form">
            <div className="mk-form-2">
              <div className="mk-field">
                <label htmlFor="name">Full name</label>
                <input className="mk-input" id="name" name="name" required minLength={2} maxLength={120} autoComplete="name" defaultValue={profile.full_name ?? ""} />
              </div>
              <div className="mk-field">
                <label htmlFor="company">Company <small>(optional)</small></label>
                <input className="mk-input" id="company" name="company" maxLength={120} autoComplete="organization" defaultValue={profile.company ?? ""} />
              </div>
            </div>
            <div className="mk-form-2">
              <div className="mk-field">
                <label htmlFor="country">Country</label>
                <select className="mk-select mk-input" id="country" name="country" required autoComplete="country" defaultValue={profile.country ?? ""}>
                  <option value="" disabled>Choose a country</option>
                  {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                </select>
              </div>
              <div className="mk-field">
                <label htmlFor="vat_id">VAT or tax ID <small>(optional)</small></label>
                <input className="mk-input" id="vat_id" name="vat_id" maxLength={40} defaultValue={profile.vat_id ?? ""} />
              </div>
            </div>
            <div className="mk-field">
              <label htmlFor="address">Billing address <small>(optional, shown on your invoice)</small></label>
              <input className="mk-input" id="address" name="address" maxLength={240} autoComplete="street-address" defaultValue={profile.address ?? ""} />
            </div>
          </div>
        </section>

        <section className="mk-box" aria-labelledby="items-title">
          <h2 id="items-title">Your items</h2>
          <CartLines items={items} />
          {already.length > 0 && (
            <div className="mk-alert">
              <AlertCircle aria-hidden="true" />
              <span>You already own {already.map((p) => p.title).join(", ")}. {already.length === 1 ? "It is" : "They are"} left out of this order and waiting in <Link href="/account/downloads">My Downloads</Link>.</span>
            </div>
          )}
        </section>
      </div>

      <aside className="mk-summary" aria-label="Order summary">
        <h2>Order summary</h2>
        {items.map((p) => (
          <div key={p.id} className="mk-sum-row"><span>{p.title}</span><span>{money(p.price_cents, p.currency)}</span></div>
        ))}
        <div className="mk-sum-row"><span>Sales tax or VAT</span><span>{total === 0 ? "None" : "Added by Polar"}</span></div>
        <div className="mk-sum-row is-total"><span>Subtotal</span><span>{money(total)}</span></div>
        <input type="hidden" name="slugs" value={JSON.stringify(items.map((p) => p.slug))} />
        <label style={{ display: "flex", gap: 10, alignItems: "start", fontSize: 14, color: "var(--mk-ink-2)" }}>
          <input type="checkbox" name="terms" required style={{ marginTop: 3 }} />
          <span>I agree to the <Link href="/terms" target="_blank">Terms</Link> and the <Link href="/license" target="_blank">License</Link>, and understand digital files can&apos;t be returned once downloaded.</span>
        </label>
        {state && !state.ok && (
          <div className="mk-alert mk-alert-error" role="alert"><AlertCircle aria-hidden="true" /> {state.error}</div>
        )}
        <button className="mk-btn mk-btn-lime mk-btn-lg mk-btn-block" type="submit" disabled={pending || items.length === 0 || Boolean(state?.ok)}>
          {pending || state?.ok ? "Opening…" : total === 0 ? "Get it free" : <>Pay {money(total)} <ArrowRight aria-hidden="true" /></>}
        </button>
        <p style={{ display: "flex", gap: 8, color: "var(--mk-ink-3)", fontSize: 13 }}>
          <Lock aria-hidden="true" style={{ width: 16, height: 16, flex: "none" }} />
          {total === 0 ? "Free products go straight to your account." : "You pay on Polar's secure page. Your files unlock as soon as Polar confirms the payment."}
        </p>
      </aside>
    </form>
  );
}
