"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Download, FileText, LayoutGrid, LifeBuoy, LogOut, Receipt, Settings, Sparkles } from "lucide-react";
import { FigmaIcon } from "@/components/market/FigmaIcon";
import { ClaudeIcon } from "@/components/market/ClaudeIcon";

// The store is gone: My projects replaces Purchases and Wishlist. Customers who bought designs before keep
// My Downloads, Figma Resources, Order History and Invoices (shown only when they have purchases).
const LINKS = [
  { href: "/account", label: "Overview", icon: LayoutGrid },
  { href: "/account/projects", label: "My projects", icon: Sparkles },
  { href: "/account/downloads", label: "My Downloads", icon: Download, buyers: true },
  { href: "/account/figma", label: "Figma Resources", icon: FigmaIcon, buyers: true },
  { href: "/account/claude", label: "Connect Claude", icon: ClaudeIcon },
  { href: "/account/orders", label: "Order History", icon: Receipt, buyers: true },
  { href: "/account/invoices", label: "Invoices", icon: FileText, buyers: true },
  { href: "/account/support", label: "Support Center", icon: LifeBuoy },
  { href: "/account/settings", label: "Account Settings", icon: Settings },
];

export function AccountNav(props: { name: string; email: string; buyer: boolean }) {
  return (
    <Suspense fallback={<AccountNavView {...props} path={null} />}>
      <AccountNavWithPath {...props} />
    </Suspense>
  );
}

function AccountNavWithPath(props: { name: string; email: string; buyer: boolean }) {
  return <AccountNavView {...props} path={usePathname()} />;
}

function AccountNavView({ name, email, buyer, path }: { name: string; email: string; buyer: boolean; path: string | null }) {
  return (
    <nav className="mk-acct-nav" aria-label="Account">
      <div className="mk-acct-user">
        <span style={{ display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: 999, background: "var(--mk-lime)", fontWeight: 700, flex: "none" }} aria-hidden="true">
          {(name || email).slice(0, 1).toUpperCase()}
        </span>
        <span style={{ minWidth: 0 }}><strong>{name || "Your account"}</strong><small>{email}</small></span>
      </div>
      {LINKS.filter((l) => buyer || !l.buyers).map(({ href, label, icon: Icon }) => {
        const active = href === "/account" ? path === href : Boolean(path?.startsWith(href));
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}>
            <Icon aria-hidden="true" /> {label}
          </Link>
        );
      })}
      <form action="/auth/signout" method="post">
        <button type="submit" style={{ width: "100%" }}><LogOut aria-hidden="true" /> Sign out</button>
      </form>
    </nav>
  );
}
