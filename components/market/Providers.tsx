"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

/*
 * Browser state for the marketplace: the cart (product slugs in localStorage), the signed-in customer's wishlist
 * (read and changed through Supabase with row level security) and a small toast.
 */

const CART_KEY = "unidev-cart";

type Toast = { text: string; href?: string; action?: string } | null;

type MarketState = {
  cart: string[];
  add: (slug: string) => void;
  remove: (slug: string) => void;
  clear: () => void;
  has: (slug: string) => boolean;
  saved: Set<string>;
  signedIn: boolean | null;
  toggleSaved: (productId: string) => Promise<"added" | "removed" | "signin">;
  toast: (t: Toast) => void;
};

const Ctx = createContext<MarketState | null>(null);

export const useMarket = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useMarket must be used inside <MarketProviders>");
  return c;
};

// The cart lives in localStorage; useSyncExternalStore keeps every tab and component in step.
const listeners = new Set<() => void>();
const readCart = (): string => {
  try {
    return localStorage.getItem(CART_KEY) ?? "[]";
  } catch {
    return "[]";
  }
};
const writeCart = (slugs: string[]) => {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify([...new Set(slugs)]));
  } catch {}
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === CART_KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};

export function MarketProviders({ children }: { children: React.ReactNode }) {
  const raw = useSyncExternalStore(subscribe, readCart, () => "[]");
  const cart = useMemo<string[]>(() => {
    try {
      const v = JSON.parse(raw);
      return Array.isArray(v) ? v.filter((s) => typeof s === "string") : [];
    } catch {
      return [];
    }
  }, [raw]);

  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [toastState, setToast] = useState<Toast>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const supabase = supabaseBrowser();
    const load = async (userId: string | null) => {
      setSignedIn(Boolean(userId));
      if (!userId) return setSaved(new Set());
      const { data } = await supabase.from("wishlist").select("product_id");
      setSaved(new Set((data ?? []).map((r) => r.product_id as string)));
    };
    supabase.auth.getUser().then(({ data }) => load(data.user?.id ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => load(session?.user.id ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const toast = useCallback((t: Toast) => {
    window.clearTimeout(timer.current);
    setToast(t);
    if (t) timer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  const add = useCallback((slug: string) => writeCart([...JSON.parse(readCart()), slug]), []);
  const remove = useCallback((slug: string) => writeCart(JSON.parse(readCart()).filter((s: string) => s !== slug)), []);
  const clear = useCallback(() => writeCart([]), []);
  const has = useCallback((slug: string) => cart.includes(slug), [cart]);

  const toggleSaved = useCallback(
    async (productId: string) => {
      const supabase = supabaseBrowser();
      const { data } = await supabase.auth.getUser();
      if (!data.user) return "signin" as const;
      const isSaved = saved.has(productId);
      const next = new Set(saved);
      if (isSaved) next.delete(productId);
      else next.add(productId);
      setSaved(next);
      const { error } = isSaved
        ? await supabase.from("wishlist").delete().eq("product_id", productId).eq("user_id", data.user.id)
        : await supabase.from("wishlist").insert({ product_id: productId, user_id: data.user.id });
      if (error) {
        setSaved(saved);
        throw error;
      }
      return isSaved ? ("removed" as const) : ("added" as const);
    },
    [saved],
  );

  const value = useMemo(
    () => ({ cart, add, remove, clear, has, saved, signedIn, toggleSaved, toast }),
    [cart, add, remove, clear, has, saved, signedIn, toggleSaved, toast],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      {toastState && (
        <div className="mk-toast" role="status">
          {toastState.text}
          {toastState.href && <Link href={toastState.href}>{toastState.action ?? "View"}</Link>}
        </div>
      )}
    </Ctx.Provider>
  );
}
