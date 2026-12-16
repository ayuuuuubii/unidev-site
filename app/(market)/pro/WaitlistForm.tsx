"use client";

import { useActionState } from "react";
import { joinWaitlist, type WaitState } from "./actions";

/** Email (+ optional website) form for the uniDev Pro waitlist. `from` says which part of the page it sits in. */
export function WaitlistForm({ from, withPlan = false, cta = "Join the waitlist" }: { from: string; withPlan?: boolean; cta?: string }) {
  const [state, action, pending] = useActionState<WaitState, FormData>(joinWaitlist, null);

  if (state?.ok) {
    return (
      <p className="pro-done" role="status">
        <b>You&apos;re on the list.</b> We&apos;ll email {state.email ?? "you"} when Pro opens, with the founding price.
      </p>
    );
  }

  return (
    <form action={action} className="pro-form" noValidate>
      <input type="hidden" name="from" value={from} />
      <label className="pro-hp" aria-hidden="true">
        Company <input name="company" tabIndex={-1} autoComplete="off" />
      </label>
      <div className="pro-fields">
        <label className="pro-f">
          <span>Email</span>
          <input className="mk-input" type="email" name="email" required autoComplete="email" placeholder="you@company.com" defaultValue={state?.email} />
        </label>
        <label className="pro-f">
          <span>Your website <small>(optional, for website → app)</small></span>
          <input className="mk-input" type="text" name="website" inputMode="url" autoComplete="url" placeholder="yourshop.com" defaultValue={state?.website} />
        </label>
      </div>
      {withPlan && (
        <fieldset className="pro-pick">
          <legend>Plan you&apos;d pick</legend>
          <label><input type="radio" name="plan" value="yearly" defaultChecked /> Yearly</label>
          <label><input type="radio" name="plan" value="monthly" /> Monthly</label>
        </fieldset>
      )}
      <button className="mk-btn mk-btn-lime" type="submit" disabled={pending}>{pending ? "Saving…" : cta}</button>
      {state?.error && <p className="pro-err" role="alert">{state.error}</p>}
      <p className="pro-fine">No payment now. One email when Pro opens.</p>
    </form>
  );
}
