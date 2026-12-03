"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { requestReset, resendConfirmation, signIn, signUp, updatePassword, type AuthState } from "@/lib/auth-actions";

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

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, linkError ? { error: "That link has expired or was already used. Sign in, or ask for a new one." } : null);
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
