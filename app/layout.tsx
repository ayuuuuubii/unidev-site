import type { Metadata } from "next";
import { Archivo, Inter } from "next/font/google";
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

// Archivo with its width axis: expanded for headlines, normal width for text.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "uniDev: mobile app designs and website templates",
  description:
    "Try three finished mobile app designs for iOS and Android right in your browser, and buy ready-made website templates as ZIP files with secure checkout by Paddle.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${archivo.variable}`}>
      <body>
        <SmoothScroll />
        <MagneticButtons />
        <CheckoutProvider>{children}</CheckoutProvider>
      </body>
    </html>
  );
}
