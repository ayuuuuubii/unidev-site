"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Mail } from "lucide-react";
import { changePassword, createTicket, resendOrderEmail, updateProfile, type FormState } from "@/app/(market)/account/actions";
import { COUNTRIES } from "@/lib/countries";

function Note({ s }: { s: FormState }) {
  if (s?.error) return <div className="mk-alert mk-alert-error" role="alert"><AlertCircle aria-hidden="true" /> {s.error}</div>;
  if (s?.ok) return <div className="mk-alert mk-alert-ok" role="status"><CheckCircle2 aria-hidden="true" /> {s.ok}</div>;
  return null;
}

export function ResendEmail({ order }: { order: string }) {
  const [s, action, pending] = useActionState<FormState, FormData>(resendOrderEmail, null);
  return (
    <form action={action} style={{ display: "grid", gap: 10 }}>
      <input type="hidden" name="order" value={order} />
      <button type="submit" className="mk-btn mk-btn-line" disabled={pending}><Mail aria-hidden="true" /> {pending ? "Sending…" : "Resend purchase email"}</button>
      <Note s={s} />
    </form>
  );
}

const TOPICS: [string, string][] = [
  ["missing_download", "I can't find my download"], ["zip_problem", "The ZIP won't download or open"], ["missing_files", "Files are missing from the ZIP"],
  ["figma_access", "I can't open the Figma file"], ["payment", "Payment problem"], ["invoice", "Invoice question"], ["other", "Something else"],
];

export function TicketForm({ products, orders, preset }: { products: { id: string; title: string }[]; orders: { id: string; number: number }[]; preset: { category?: string; product?: string; order?: string } }) {
  const [s, action, pending] = useActionState<FormState, FormData>(createTicket, null);
  return (
    <form action={action} className="mk-form" key={s?.ok ?? "form"}>
      <div className="mk-field">
        <label htmlFor="category">What is it about?</label>
        <select className="mk-input" id="category" name="category" required defaultValue={preset.category ?? ""}>
          <option value="" disabled>Choose a topic</option>
          {TOPICS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div className="mk-form-2">
        <div className="mk-field">
          <label htmlFor="product">Product <small>(optional)</small></label>
          <select className="mk-input" id="product" name="product" defaultValue={preset.product ?? ""}>
            <option value="">None</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        <div className="mk-field">
          <label htmlFor="order">Order <small>(optional)</small></label>
          <select className="mk-input" id="order" name="order" defaultValue={preset.order ?? ""}>
            <option value="">None</option>
            {orders.map((o) => <option key={o.id} value={o.id}>Order #{o.number}</option>)}
          </select>
        </div>
      </div>
      <div className="mk-field">
        <label htmlFor="description">Describe the problem</label>
        <textarea className="mk-textarea mk-input" id="description" name="description" required minLength={10} maxLength={4000} rows={5} style={{ paddingBlock: 12 }} />
      </div>
      <Note s={s} />
      <button type="submit" className="mk-btn mk-btn-ink mk-btn-lg" disabled={pending} style={{ justifySelf: "start" }}>{pending ? "Sending…" : "Open ticket"}</button>
    </form>
  );
}

type Profile = { full_name: string | null; company: string | null; country: string | null; address: string | null; vat_id: string | null };

export function ProfileForm({ profile }: { profile: Profile }) {
  const [s, action, pending] = useActionState<FormState, FormData>(updateProfile, null);
  return (
    <form action={action} className="mk-form">
      <div className="mk-form-2">
        <div className="mk-field"><label htmlFor="full_name">Full name</label><input className="mk-input" id="full_name" name="full_name" required minLength={2} defaultValue={profile.full_name ?? ""} autoComplete="name" /></div>
        <div className="mk-field"><label htmlFor="company">Company <small>(optional)</small></label><input className="mk-input" id="company" name="company" defaultValue={profile.company ?? ""} autoComplete="organization" /></div>
      </div>
      <div className="mk-form-2">
        <div className="mk-field">
          <label htmlFor="country">Country</label>
          <select className="mk-input" id="country" name="country" defaultValue={profile.country ?? ""}>
            <option value="">Not set</option>
            {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <div className="mk-field"><label htmlFor="vat_id">VAT or tax ID <small>(optional)</small></label><input className="mk-input" id="vat_id" name="vat_id" defaultValue={profile.vat_id ?? ""} /></div>
      </div>
      <div className="mk-field"><label htmlFor="address">Billing address <small>(optional)</small></label><input className="mk-input" id="address" name="address" defaultValue={profile.address ?? ""} autoComplete="street-address" /></div>
      <Note s={s} />
      <button type="submit" className="mk-btn mk-btn-ink" disabled={pending} style={{ justifySelf: "start" }}>{pending ? "Saving…" : "Save details"}</button>
    </form>
  );
}

export function PasswordForm() {
  const [s, action, pending] = useActionState<FormState, FormData>(changePassword, null);
  return (
    <form action={action} className="mk-form" key={s?.ok ?? "pw"}>
      <div className="mk-form-2">
        <div className="mk-field"><label htmlFor="current">Current password</label><input className="mk-input" id="current" name="current" type="password" required autoComplete="current-password" /></div>
        <div className="mk-field"><label htmlFor="password">New password</label><input className="mk-input" id="password" name="password" type="password" required minLength={8} autoComplete="new-password" /></div>
      </div>
      <Note s={s} />
      <button type="submit" className="mk-btn mk-btn-ink" disabled={pending} style={{ justifySelf: "start" }}>{pending ? "Saving…" : "Change password"}</button>
    </form>
  );
}
