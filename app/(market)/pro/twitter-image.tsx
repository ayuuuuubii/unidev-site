import { ogCard, OG_SIZE } from "@/lib/og/card";

export const alt = "uniDev Pro: your website, now an iPhone and Android app";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({
    eyebrow: "uniDev Pro",
    title: "Your website, now an app.",
    sub: "Paste your link. Get six iPhone and Android screens in your brand.",
    shots: ["vela-fashion-shop-app", "m-snack-food-delivery-app", "fennec-banking-app"],
  });
}
