import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { Shape } from "@/components/u/Shape";
import { supabaseServer } from "@/lib/supabase/server";
import { decide } from "./actions";

export const metadata: Metadata = { title: "Connect to uniDev", robots: { index: false } };

/*
 * Supabase Auth's OAuth server sends the customer here when Claude (or another MCP client) asks to connect to their
 * uniDev account. The proxy has already made sure they are signed in.
 */
type Search = Promise<{ authorization_id?: string }>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<div className="mk-wrap mk-consent"><div className="mk-consent-card mk-skel" aria-busy="true" style={{ minHeight: 360 }} /></div>}>
      <Consent searchParams={searchParams} />
    </Suspense>
  );
}

async function Consent({ searchParams }: { searchParams: Search }) {
  const { authorization_id: id } = await searchParams;
  if (!id) return <Problem text="This link is missing its authorization request. Start connecting again from Claude." />;

  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
  if (error || !data) return <Problem text="This connection request has expired or was already used. Start connecting again from Claude." />;
  if ("redirect_url" in data) redirect(data.redirect_url); // already approved before

  const app = data.client.name || "An app";
  return (
    <div className="mk-wrap mk-consent">
      <div className="mk-consent-card">
        <Shape shape="lock" className="mk-consent-shape" />
        <h1>Connect {app} to your uniDev account</h1>
        <p className="mk-consent-who">Signed in as <strong>{data.user.email}</strong></p>
        <p>{app} will be able to:</p>
        <ul className="mk-consent-list">
          <li><Check aria-hidden="true" /> See the list of designs you own</li>
          <li><Check aria-hidden="true" /> Read the files of those designs (code, styles and screens)</li>
          <li><Check aria-hidden="true" /> Make download links for them that work for 10 minutes</li>
        </ul>
        <p className="mk-consent-note">It can&apos;t buy anything, change your account or see your payment details. You can disconnect it at any time from Claude&apos;s settings.</p>
        <form action={decide} className="mk-consent-actions">
          <input type="hidden" name="id" value={id} />
          <button className="mk-btn mk-btn-line" name="decision" value="deny">Cancel</button>
          <button className="mk-btn mk-btn-ink" name="decision" value="approve">Allow access</button>
        </form>
      </div>
    </div>
  );
}

function Problem({ text }: { text: string }) {
  return (
    <div className="mk-wrap mk-consent">
      <div className="mk-consent-card">
        <h1>We couldn&apos;t connect</h1>
        <p>{text}</p>
      </div>
    </div>
  );
}
