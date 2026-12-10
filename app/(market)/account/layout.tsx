import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountNav } from "@/components/market/AccountNav";
import { requireUser } from "@/lib/account";
import { supabaseServer } from "@/lib/supabase/server";
import "@/components/market/account.css";

export const metadata: Metadata = { title: { default: "My account", template: "%s · My account · unidev.online" }, robots: { index: false } };

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mk-wrap mk-acct">
      <Suspense fallback={<nav className="mk-acct-nav" style={{ minHeight: 420 }} aria-busy="true" />}>
        <Nav />
      </Suspense>
      <div className="mk-acct-main">
        <Suspense fallback={<div className="mk-skel" aria-busy="true" />}>{children}</Suspense>
      </div>
    </div>
  );
}

async function Nav() {
  const user = await requireUser();
  const supabase = await supabaseServer();
  const { count } = await supabase.from("entitlements").select("product_id", { count: "exact", head: true });
  return <AccountNav name={(user.user_metadata?.full_name as string) ?? ""} email={user.email ?? ""} buyer={(count ?? 0) > 0} />;
}
