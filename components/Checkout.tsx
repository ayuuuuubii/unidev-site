"use client";

import { initializePaddle, type Environments, type Paddle } from "@paddle/paddle-js";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

type CheckoutCtx = {
  buy: (priceId: string | undefined, label: string) => void;
  notify: (message: string) => void;
};

const Ctx = createContext<CheckoutCtx | null>(null);

/* Polar: its embed script opens a product's checkout link as an overlay on this page. Loaded on the first click. */
const isPolarUrl = (v: string) => /^https:\/\/buy\.polar\.sh\/polar_cl_[A-Za-z0-9]+$/.test(v);
const USE_POLAR = process.env.NEXT_PUBLIC_POLAR === "1";

export function useCheckout() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCheckout must be used inside <CheckoutProvider>");
  return ctx;
}

export function CheckoutProvider({ children }: { children: React.ReactNode }) {
  const [paddle, setPaddle] = useState<Paddle | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
    if (USE_POLAR || !token || paddle?.Initialized) return;
    initializePaddle({
      token,
      // Live client-side tokens start with "live_", sandbox ones with "test_": follow the token so they can never mismatch.
      environment: (token.startsWith("live_") ? "production" : "sandbox") as Environments,
      eventCallback: (event) => {
        if (event.type === "checkout.warning") console.warn("[Paddle]", event.detail);
        else if (event.name === "checkout.error" || event.name === "checkout.payment.error")
          console.error("[Paddle]", event.name, event.code, event.detail);
      },
      checkout: {
        settings: {
          variant: "one-page",
          theme: "light",
          successUrl: `${window.location.origin}/checkout/success`,
        },
      },
    }).then((p) => p && setPaddle(p));
  }, [paddle?.Initialized]);

  const notify = useCallback((message: string) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3600);
  }, []);

  const buy = useCallback(
    (priceId: string | undefined, label: string) => {
      if (!priceId) {
        notify(`${label}: checkout isn't connected yet. Write to us and we'll send you a payment link.`);
        return;
      }
      if (isPolarUrl(priceId)) {
        import("@polar-sh/checkout/embed")
          .then(({ PolarEmbedCheckout }) => PolarEmbedCheckout.create(priceId, { theme: "light" }))
          // Overlay blocked or script failed: the same checkout still works as a normal page.
          .catch(() => window.location.assign(priceId));
        return;
      }
      if (!paddle) {
        notify("Checkout is still loading. Try again in a second.");
        return;
      }
      paddle.Checkout.open({ items: [{ priceId, quantity: 1 }] });
    },
    [paddle, notify],
  );

  return (
    <Ctx.Provider value={{ buy, notify }}>
      {children}
      <div className={`toast${toast ? " is-on" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </Ctx.Provider>
  );
}

export function BuyButton({
  priceId,
  label,
  children,
  variant = "primary",
  className = "",
}: {
  priceId?: string;
  label: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const { buy } = useCheckout();
  return (
    <button type="button" className={`btn btn-${variant} ${className}`} onClick={() => buy(priceId, label)}>
      {children}
    </button>
  );
}
