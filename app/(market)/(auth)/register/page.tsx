import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/market/AuthShell";
import { RegisterForm, GoogleSignIn } from "@/components/market/AuthForms";
import { currentUser } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };
type Search = Promise<{ next?: string }>;

export default function RegisterPage({ searchParams }: { searchParams: Search }) {
  return (
    <AuthShell>
      <header>
        <h1>Create your account</h1>
        <p style={{ color: "var(--mk-ink-2)" }}>One account keeps every app you design, with its versions. Your first 2 generations are free.</p>
      </header>
      <Suspense fallback={<div style={{ minHeight: 420 }} />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function Form({ searchParams }: { searchParams: Search }) {
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next);
  return (
    <>
      <GoogleSignIn next={next} label="Sign up with Google" />
      <RegisterForm next={next} />
      <p className="mk-auth-foot">Already have an account? <Link className="mk-link" href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></p>
    </>
  );
}
