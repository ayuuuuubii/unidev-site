import { readFile } from "node:fs/promises";
import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

// Static URLs so the files are bundled with the function that renders the card.
const FILES = {
  "fennec-banking-app": new URL("./fennec-banking-app.jpg", import.meta.url),
  "m-snack-food-delivery-app": new URL("./m-snack-food-delivery-app.jpg", import.meta.url),
  "wayfare-flight-booking-app": new URL("./wayfare-flight-booking-app.jpg", import.meta.url),
  "vela-fashion-shop-app": new URL("./vela-fashion-shop-app.jpg", import.meta.url),
};
const LOGO = new URL("./logo-loop.png", import.meta.url);
export type OgShot = keyof typeof FILES;
const SHOTS: OgShot[] = ["fennec-banking-app", "m-snack-food-delivery-app", "wayfare-flight-booking-app"];

async function shot(name: OgShot) {
  const buf = await readFile(FILES[name]);
  return `data:image/jpeg;base64,${buf.toString("base64")}`;
}

/** Archivo at one weight, only the letters used. Falls back to the default font when offline. */
async function archivo(weight: 400 | 800, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Archivo:wght@${weight}&text=${encodeURIComponent(text)}`)).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** The share card: headline on the left, three real app screens on the right. */
export async function ogCard({ eyebrow, title, sub, shots = SHOTS }: { eyebrow: string; title: string; sub: string; shots?: OgShot[] }) {
  const [imgs, logo, bold, regular] = await Promise.all([
    Promise.all(shots.map(shot)),
    readFile(LOGO).then((b) => `data:image/png;base64,${b.toString("base64")}`),
    archivo(800, title),
    archivo(400, `${eyebrow}${sub}`),
  ]);
  const fonts = [
    ...(bold ? [{ name: "Archivo", data: bold, weight: 800 as const, style: "normal" as const }] : []),
    ...(regular ? [{ name: "Archivo", data: regular, weight: 400 as const, style: "normal" as const }] : []),
  ];
  // The site's own look: warm paper, ink type, amber accent and the U + sloth mark from the header.
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#faf8f4", color: "#0e0e12", padding: "56px 0 0 72px", position: "relative", overflow: "hidden", fontFamily: "Archivo", fontWeight: 400 }}>
        <div style={{ position: "absolute", right: -160, top: -120, width: 760, height: 760, borderRadius: 760, background: "#fff4df" }} />
        <div style={{ display: "flex", flexDirection: "column", width: 540, zIndex: 2 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered by ImageResponse */}
          <img src={logo} alt="" width={72} height={72} />
          <div style={{ display: "flex", marginTop: 52 }}>
            <div style={{ fontSize: 22, color: "#8a5300", background: "#fff4df", border: "1.5px solid #f8c870", borderRadius: 999, padding: "8px 18px" }}>{eyebrow}</div>
          </div>
          <div style={{ marginTop: 22, fontSize: 60, lineHeight: 1.04, fontWeight: 800, letterSpacing: -1.5 }}>{title}</div>
          <div style={{ marginTop: 22, fontSize: 26, lineHeight: 1.38, color: "#5c5c66", maxWidth: 500 }}>{sub}</div>
        </div>
        {imgs.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- rendered by ImageResponse, not the browser
          <img
            key={i}
            src={src}
            alt=""
            width={250}
            height={541}
            style={{ position: "absolute", left: 650 + i * 185, top: [120, 70, 160][i], borderRadius: 36, border: "7px solid #0e0e12", boxShadow: "0 24px 60px rgba(14,14,18,0.22)", transform: `rotate(${[-6, 0, 6][i]}deg)` }}
          />
        ))}
      </div>
    ),
    { ...OG_SIZE, fonts },
  );
}
