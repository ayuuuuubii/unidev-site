import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { CheckoutProvider } from "@/components/Checkout";
import { SmoothScroll } from "@/components/SmoothScroll";
import "./globals.css";
import "./story.css";
import "./pricing.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "uniDev — Website templates, web apps and automations",
  description:
    "Buy a finished website as a ZIP, a business web app set up for you, or automation systems for your orders and leads. Secure checkout by Paddle.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <SmoothScroll />
        <CheckoutProvider>{children}</CheckoutProvider>
      </body>
    </html>
  );
}
