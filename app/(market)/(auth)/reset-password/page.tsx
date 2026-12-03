import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/market/AuthShell";
import { ResetForm } from "@/components/market/AuthForms";
import { currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPage() {
  return (
    <AuthShell>
      <header>
        <h1>Choose a new password</h1>
      </header>
      <Suspense fallback={<div style={{ minHeight: 260 }} />}>
        <Gate />
      </Suspense>
    </AuthShell>
  );
}

async function Gate() {
  if (!(await currentUser())) {
    return (
      <div className="mk-form">
        <p style={{ color: "var(--mk-ink-2)" }}>This page opens from the link in your reset email. The link may have expired.</p>
        <Link className="mk-btn mk-btn-ink mk-btn-lg mk-btn-block" href="/forgot-password">Send a new link</Link>
      </div>
    );
  }
  return <ResetForm />;
}
