import { Title } from "@/components/market/AccountBits";
import { PasswordForm, ProfileForm } from "@/components/market/AccountForms";
import { requireUser } from "@/lib/account";
import { supabaseServer } from "@/lib/supabase/server";
import { LEGAL } from "@/lib/legal";
import { StudioKeyForm } from "@/components/market/StudioKeyForm";

export const metadata = { title: "Account Settings" };

export default async function Settings() {
  const user = await requireUser("/account/settings");
  const supabase = await supabaseServer();
  const { data } = await supabase.from("profiles").select("full_name,company,country,address,vat_id").eq("id", user.id).maybeSingle();
  return (
    <>
      <Title title="Account Settings" sub={`Signed in as ${user.email}`} />
      <section className="mk-box">
        <h2>Billing details</h2>
        <ProfileForm profile={data ?? { full_name: null, company: null, country: null, address: null, vat_id: null }} />
      </section>
      <section className="mk-box" id="studio">
        <h2>Studio: your own Claude</h2>
        <StudioKeyForm />
      </section>
      <section className="mk-box">
        <h2>Password</h2>
        <PasswordForm />
      </section>
      <section className="mk-box">
        <h2>Delete account</h2>
        <p style={{ color: "var(--mk-ink-2)" }}>To close your account and erase your personal data, write to <a className="mk-link" href={`mailto:${LEGAL.email}?subject=Delete%20my%20account`}>{LEGAL.email}</a> from {user.email}. Order and invoice records we must keep by law are kept for the legal period.</p>
      </section>
    </>
  );
}
