import type { Metadata, Viewport } from "next";
import { fontVars } from "@/lib/fonts";
import "./globals.css";
import "./live-edit.css";
import "./live-edit-phone.css";
import { Suspense } from "react";
import { LiveEdit } from "@/components/dev/LiveEdit";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.unidev.online"),
  title: { default: "unidev.online: website templates, dashboards and mobile app designs", template: "%s · unidev.online" },
  description:
    "Discover premium website templates, UI kits and mobile app designs for creators, developers and businesses. Pay once, download any time from your account.",
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars}>
      <body>
        {children}
        {process.env.NODE_ENV === "development" && <Suspense fallback={null}><LiveEdit /></Suspense>}
        <Analytics />
      </body>
    </html>
  );
}
