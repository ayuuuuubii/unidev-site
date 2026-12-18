import { ogCard, OG_SIZE } from "@/lib/og/card";

export const alt = "uniDev Studio: build iPhone and Android apps with AI";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({
    eyebrow: "uniDev Studio",
    title: "Build iPhone and Android apps with AI.",
    sub: "Describe your app. Get the design, the Figma file and React Native code.",
  });
}
