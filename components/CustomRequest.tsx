"use client";

import { useState } from "react";
import { AppWindow, LayoutTemplate, Send, Workflow } from "lucide-react";

const TYPES = [
  { value: "website", label: "Website", Icon: LayoutTemplate },
  { value: "app", label: "Web app", Icon: AppWindow },
  { value: "automation", label: "Automation", Icon: Workflow },
] as const;

const BUDGETS = ["Under $300", "$300 – $1,000", "$1,000 – $3,000", "Over $3,000", "Not sure yet"];

type Status = { state: "idle" } | { state: "sending" } | { state: "sent"; email: string } | { state: "error"; message: string };

export function CustomRequest() {
  const [type, setType] = useState<string>("website");
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data = {
      type,
      description: String(form.get("description") || "").trim(),
      budget: String(form.get("budget") || ""),
      name: String(form.get("name") || "").trim(),
      email: String(form.get("email") || "").trim(),
    };
    const next: Record<string, string> = {};
    if (data.description.length < 20) next.description = "Tell us a bit more: at least 20 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) next.email = "Enter an email we can reply to.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setStatus({ state: "sending" });
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "The request didn't go through.");
      setStatus({ state: "sent", email: data.email });
    } catch (err) {
      setStatus({ state: "error", message: err instanceof Error ? err.message : "The request didn't go through." });
    }
  }

  if (status.state === "sent") {
    return (
      <div className="request-card request-done" role="status">
        <h3>Request sent</h3>
        <p>
          We&apos;ll reply to <strong>{status.email}</strong> within 2 working days with questions or a fixed quote.
          You pay through Paddle only once you accept the quote.
        </p>
        <button type="button" className="btn btn-secondary" onClick={() => setStatus({ state: "idle" })}>
          Send another request
        </button>
      </div>
    );
  }

  return (
    <form className="request-card" onSubmit={onSubmit} noValidate>
      <fieldset className="type-picker">
        <legend>What do you need?</legend>
        <div className="type-options">
          {TYPES.map(({ value, label, Icon }) => (
            <label key={value} className={`type-option${type === value ? " is-on" : ""}`}>
              <input type="radio" name="type" value={value} checked={type === value} onChange={() => setType(value)} />
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor="description">Describe it</label>
        <textarea
          id="description"
          name="description"
          rows={5}
          aria-invalid={!!errors.description}
          aria-describedby={errors.description ? "description-err" : "description-help"}
          placeholder="Example: an online shop for my clothing brand, about 40 products, with WhatsApp order alerts."
        />
        {errors.description ? (
          <p className="field-error" id="description-err">
            {errors.description}
          </p>
        ) : (
          <p className="field-help" id="description-help">
            What it should do, who uses it, and any site you like the look of.
          </p>
        )}
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="name">Your name</label>
          <input id="name" name="name" autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-err" : undefined}
          />
          {errors.email && (
            <p className="field-error" id="email-err">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div className="field">
        <label htmlFor="budget">Budget</label>
        <select id="budget" name="budget" defaultValue="Not sure yet">
          {BUDGETS.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </div>

      {status.state === "error" && (
        <p className="field-error" role="alert">
          {status.message} Try again, or email us directly.
        </p>
      )}

      <button className="btn btn-primary btn-block" type="submit" disabled={status.state === "sending"}>
        <Send aria-hidden="true" />
        {status.state === "sending" ? "Sending request…" : "Send request"}
      </button>
    </form>
  );
}
