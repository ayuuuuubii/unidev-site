"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMarket } from "@/components/market/Providers";

/** While Polar confirms a payment, re-reads the order every few seconds (for up to three minutes). Clears the cart once done. */
export function OrderPoller({ status }: { status: string }) {
  const router = useRouter();
  const { clear } = useMarket();
  useEffect(() => {
    if (status === "paid" || status === "free") {
      clear();
      return;
    }
    if (status !== "pending") return;
    const started = Date.now();
    const t = window.setInterval(() => {
      if (Date.now() - started > 180_000) return window.clearInterval(t);
      router.refresh();
    }, 3000);
    return () => window.clearInterval(t);
  }, [status, router, clear]);
  return null;
}
