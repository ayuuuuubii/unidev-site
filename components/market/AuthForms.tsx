"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { useFormStatus } from "react-dom";
import { requestReset, resendConfirmation, signIn, signInWithGoogle, signUp, updatePassword, type AuthState } from "@/lib/auth-actions";

function Message({ state }: { state: AuthState }) {
  if (state?.error) return <div className="mk-alert mk-alert-error" role="alert"><AlertCircle aria-hidden="true" /> {state.error}</div>;
  if (state?.ok) return <div className="mk-alert mk-alert-ok" role="status"><CheckCircle2 aria-hidden="true" /> {state.ok}</div>;
  return null;
}

function Password({ name = "password", label = "Password", autoComplete, minLength }: { name?: string; label?: string; autoComplete: string; minLength?: number }) {
  const [show, setShow] = useState(false);
  return (
    <div className="mk-field">
      <label htmlFor={name}>{label}</label>
      <div style={{ position: "relative" }}>
        <input className="mk-input" id={name} name={name} type={show ? "text" : "password"} required minLength={minLength} autoComplete={autoComplete} style={{ paddingRight: 48 }} />
        <button type="button" className="mk-btn mk-btn-ghost mk-btn-sm" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} style={{ position: "absolute", right: 4, top: 5, padding: "0 10px" }}>
          {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

/** Shown once Google is switched on in Supabase (NEXT_PUBLIC_GOOGLE_AUTH=1). */
export const googleOn = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "1";

function GoogleSubmit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="mk-btn mk-btn-line mk-btn-lg mk-btn-block mk-google" disabled={pending}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
      {pending ? "Opening Google…" : label}
    </button>
  );
}

/** "Continue with Google", with an "or" line under it, above the email form. */
export function GoogleSignIn({ next, label = "Continue with Google" }: { next: string; label?: string }) {
  if (!googleOn) return null;
  return (
    <>
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <GoogleSubmit label={label} />
      </form>
      <div className="mk-or" role="separator"><span>or with email</span></div>
    </>
  );
}

export function LoginForm({ next, linkError, googleError = false }: { next: string; linkError: boolean; googleError?: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, linkError ? { error: "That link has expired or was already used. Sign in, or ask for a new one." } : googleError ? { error: "Google sign-in didn't work. Try again, or sign in with your email." } : null);
  const [resent, setResent] = useState<AuthState>(null);
  const [sending, start] = useTransition();
  return (
    <form action={action} className="mk-form">
      <input type="hidden" name="next" value={next} />
      <div className="mk-field">
        <label htmlFor="email">Email</label>
        <input className="mk-input" id="email" name="email" type="email" required autoComplete="email" defaultValue={state?.email} />
      </div>
      <Password autoComplete="current-password" />
      <Link href="/forgot-password" className="mk-link" style={{ justifySelf: "end", fontSize: 14 }}>Forgot password?</Link>
      <Message state={resent ?? state} />
      {state?.unconfirmed && !resent && (
        <button type="button" className="mk-btn mk-btn-line" disabled={sending} onClick={() => start(async () => setResent(await resendConfirmation(state.email ?? "")))}>
          {sending ? "Sending…" : "Send the confirmation link again"}
        </button>
      )}
      <button type="submit" className="mk-btn mk-btn-ink mk-btn-lg mk-btn-block" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUp, null);
  if (state?.ok) return <Message state={state} />;
  return (
    <form action={action} className="mk-form">
      <input type="hidden" name="next" value={next} />
      <div className="mk-field">
        <label htmlFor="name">Full name</label>
        <input className="mk-input" id="name" name="name" required minLength={2} maxLength={120} autoComplete="name" />
      </div>
      <div className="mk-field">
        <label htmlFor="email">Email</label>
        <input className="mk-input" id="email" name="email" type="email" required autoComplete="email" defaultValue={state?.email} />
      </div>
      <Password autoComplete="new-password" minLength={8} />
      <small style={{ color: "var(--mk-ink-3)", marginTop: -8 }}>At least 8 characters.</small>
      <label style={{ display: "flex", gap: 10, alignItems: "start", fontSize: 14, color: "var(--mk-ink-2)" }}>
        <input type="checkbox" name="terms" required style={{ marginTop: 3 }} />
        <span>I agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</span>
      </label>
      <Message state={state} />
      <button type="submit" className="mk-btn mk-btn-ink mk-btn-lg mk-btn-block" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestReset, null);
  return (
    <form action={action} className="mk-form">
      <div className="mk-field">
        <label htmlFor="email">Email</label>
        <input className="mk-input" id="email" name="email" type="email" required autoComplete="email" defaultValue={state?.email} />
      </div>
      <Message state={state} />
      <button type="submit" className="mk-btn mk-btn-ink mk-btn-lg mk-btn-block" disabled={pending}>{pending ? "Sending…" : "Send reset link"}</button>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, null);
  return (
    <form action={action} className="mk-form">
      <Password label="New password" autoComplete="new-password" minLength={8} />
      <Password name="confirm" label="Repeat new password" autoComplete="new-password" minLength={8} />
      <Message state={state} />
      <button type="submit" className="mk-btn mk-btn-ink mk-btn-lg mk-btn-block" disabled={pending}>{pending ? "Saving…" : "Save new password"}</button>
    </form>
  );
}
