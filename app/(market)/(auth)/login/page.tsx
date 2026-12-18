import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/market/AuthShell";
import { LoginForm, GoogleSignIn } from "@/components/market/AuthForms";
import { currentUser } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
type Search = Promise<{ next?: string; error?: string }>;

export default function LoginPage({ searchParams }: { searchParams: Search }) {
  return (
    <AuthShell>
      <header>
        <h1>Sign in</h1>
        <p style={{ color: "var(--mk-ink-2)" }}>Get back to your apps, your projects and the studio.</p>
      </header>
      <Suspense fallback={<div style={{ minHeight: 320 }} />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function Form({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await currentUser()) redirect(next);
  return (
    <>
      <GoogleSignIn next={next} label="Continue with Google" />
      <LoginForm next={next} linkError={sp.error === "link"} googleError={sp.error === "google"} />
      <p className="mk-auth-foot">New here? <Link className="mk-link" href={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link></p>
    </>
  );
}
