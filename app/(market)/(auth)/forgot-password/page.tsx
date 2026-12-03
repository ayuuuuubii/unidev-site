import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/market/AuthShell";
import { ForgotForm } from "@/components/market/AuthForms";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthShell>
      <header>
        <h1>Reset your password</h1>
        <p style={{ color: "var(--mk-ink-2)" }}>Enter the email on your account and we&apos;ll send you a link to choose a new password.</p>
      </header>
      <ForgotForm />
      <p className="mk-auth-foot">Remembered it? <Link className="mk-link" href="/login">Sign in</Link></p>
    </AuthShell>
  );
}
