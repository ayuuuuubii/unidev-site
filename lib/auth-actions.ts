"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

export type AuthState = { error?: string; ok?: string; email?: string; unconfirmed?: boolean } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const field = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);


async function origin() {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) return site.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

export async function signIn(_: AuthState, f: FormData): Promise<AuthState> {
  const email = field(f, "email").toLowerCase();
  const password = String(f.get("password") ?? "");
  if (!EMAIL.test(email) || !password) return { error: "Enter your email and password.", email };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") return { error: "Confirm your email first. We can send the link again.", email, unconfirmed: true };
    if (error.status === 429) return { error: "Too many attempts. Wait a minute and try again.", email };
    return { error: "That email and password don't match an account.", email };
  }
  redirect(safeNext(field(f, "next", 500)));
}

/** Google sign-in: Supabase sends the visitor to Google, then back to /auth/callback, which opens the session. */
export async function signInWithGoogle(f: FormData): Promise<void> {
  const next = safeNext(field(f, "next", 500));
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}`, queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) {
    console.error("google sign-in failed", error);
    redirect(`/login?error=google&next=${encodeURIComponent(next)}`);
  }
  redirect(data.url);
}

export async function signUp(_: AuthState, f: FormData): Promise<AuthState> {
  const name = field(f, "name", 120);
  const email = field(f, "email").toLowerCase();
  const password = String(f.get("password") ?? "");
  if (name.length < 2) return { error: "Enter your name.", email };
  if (!EMAIL.test(email)) return { error: "Enter a valid email address.", email };
  if (password.length < 8) return { error: "Use at least 8 characters for your password.", email };
  if (f.get("terms") !== "on") return { error: "Accept the terms to create an account.", email };
  const next = safeNext(field(f, "next", 500));
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name }, emailRedirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) {
    if (error.code === "weak_password") return { error: "Choose a stronger password: mix letters, numbers and symbols.", email };
    if (error.status === 429) return { error: "Too many sign-ups from here. Try again in a little while.", email };
    if (error.code === "user_already_exists") return { error: "An account with this email already exists. Sign in instead, or reset your password if you forgot it.", email };
    console.error("signUp failed", error);
    return { error: "We could not create your account. Please try again.", email };
  }
  if (data.session) redirect(next);
  return { ok: `We sent a confirmation link to ${email}. Open it to activate your account.`, email };
}

export async function resendConfirmation(email: string): Promise<AuthState> {
  if (!EMAIL.test(email)) return { error: "Enter a valid email address." };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${await origin()}/auth/callback?next=/account` } });
  if (error?.status === 429) return { error: "Please wait a minute before asking for another email.", email };
  return { ok: `If ${email} is waiting for confirmation, a new link is on its way.`, email };
}

export async function requestReset(_: AuthState, f: FormData): Promise<AuthState> {
  const email = field(f, "email").toLowerCase();
  if (!EMAIL.test(email)) return { error: "Enter a valid email address.", email };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await origin()}/auth/callback?next=/reset-password` });
  if (error?.status === 429) return { error: "Please wait a minute before asking for another email.", email };
  // Same answer whether or not the account exists, so the form can't be used to find accounts.
  return { ok: `If an account uses ${email}, a link to reset the password is on its way.`, email };
}

export async function updatePassword(_: AuthState, f: FormData): Promise<AuthState> {
  const password = String(f.get("password") ?? "");
  const confirm = String(f.get("confirm") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters for your password." };
  if (password !== confirm) return { error: "The two passwords don't match." };
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "This reset link has expired. Ask for a new one." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return { error: "Choose a password you haven't used here before." };
    if (error.code === "weak_password") return { error: "Choose a stronger password." };
    return { error: "We could not change your password. Please try again." };
  }
  redirect("/account?password=updated");
}
