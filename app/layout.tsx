import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { CheckoutProvider } from "@/components/Checkout";
import { SmoothScroll } from "@/components/SmoothScroll";
import { MagneticButtons } from "@/components/MagneticButtons";
import "./globals.css";
import "./story.css";
import "./pricing.css";
import "./mobile.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "uniDev — Ready-made website templates as ZIP files",
  description:
    "Buy a finished website template once and download it as a ZIP. Light and dark themes, plain HTML, CSS and JavaScript, live demos, and secure checkout by Paddle.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <SmoothScroll />
        <MagneticButtons />
        <CheckoutProvider>{children}</CheckoutProvider>
      </body>
    </html>
  );
}
