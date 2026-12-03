import { Archivo, Inter } from "next/font/google";

// The site's two typefaces, shared by the root layout and the page builder's preview.
export const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
// Archivo with its width axis: widened for headlines.
export const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"], display: "swap" });
export const fontVars = `${inter.variable} ${archivo.variable}`;
