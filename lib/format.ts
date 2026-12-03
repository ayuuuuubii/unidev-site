// Formatting shared by server and browser code.

export type Format = "zip" | "figma";

export const money = (cents: number, currency = "usd") =>
  cents === 0
    ? "Free"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency.toUpperCase(),
        minimumFractionDigits: cents % 100 ? 2 : 0,
        maximumFractionDigits: cents % 100 ? 2 : 0,
      }).format(cents / 100);

export const FORMAT_LABEL: Record<Format, string> = { zip: "ZIP", figma: "Figma" };

export const formatList = (formats: Format[]) => formats.map((f) => FORMAT_LABEL[f]).join(" + ");

export const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
