import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/admin";
import "../market.css";
import "./admin.css";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · unidev.online" }, robots: { index: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mk ad">
      <Suspense fallback={<div className="ad-shell"><nav className="ad-nav" /><main className="ad-main mk-skel" /></div>}>
        <Shell>{children}</Shell>
      </Suspense>
    </div>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();
  return (
    <div className="ad-shell">
      <AdminNav email={user.email ?? ""} />
      <main className="ad-main">{children}</main>
    </div>
  );
}
