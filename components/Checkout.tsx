"use client";

import { initializePaddle, type Environments, type Paddle } from "@paddle/paddle-js";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

type CheckoutCtx = {
  buy: (priceId: string | undefined, label: string) => void;
  notify: (message: string) => void;
};

const Ctx = createContext<CheckoutCtx | null>(null);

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
    if (!token || paddle?.Initialized) return;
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
        notify(`${label}: checkout isn't connected yet. Add its Paddle price ID to .env.local.`);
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
