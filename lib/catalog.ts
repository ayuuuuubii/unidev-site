import type { AppId } from "@/lib/apps";

// Product catalog for uniDev: ready-made website templates sold as downloadable ZIP files.
// Each product reads its checkout (Polar checkout link or Paddle price ID) from an env var, so sandbox and live
// IDs can be swapped without touching code (see .env.example).

export type Product = {
  id: string;
  name: string;
  summary: string;
  price: number; // USD, one-time
  includes: string[];
  priceId?: string;
  /** Folder under /demos with the live, clickable version of the template. */
  demo?: string;
  /** ZIP files in private/zips that a buyer of this product receives. */
  files: ZipName[];
};

export type ZipName =
  | "portfolio-template.zip"
  | "agency-template.zip"
  | "saas-template.zip"
  | "fennec-app.zip"
  | "msnack-app.zip"
  | "wayfare-app.zip"
  | "kora-app.zip"
  | "stride-app.zip"
  | "vela-app.zip";

const env = (key: string) => process.env[key] || undefined;
/**
 * What a Buy button opens: the product's Polar checkout link (NEXT_PUBLIC_POLAR_URL_<KEY>) when the site runs on
 * Polar, otherwise its Paddle price ID (NEXT_PUBLIC_PADDLE_PRICE_<KEY>). Components pass it to useCheckout().buy.
 */
const checkout = (key: string) =>
  (process.env.NEXT_PUBLIC_POLAR === "1" ? env(`NEXT_PUBLIC_POLAR_URL_${key}`) : undefined) ?? env(`NEXT_PUBLIC_PADDLE_PRICE_${key}`);

export const templates: Product[] = [
  {
    id: "tpl-portfolio",
    name: "Portfolio",
    summary: "A bold personal site for designers, developers and creators: work index, about, testimonials and contact.",
    price: 39,
    demo: "portfolio",
    files: ["portfolio-template.zip"],
    includes: ["Animated hero and project hover previews", "Light and dark themes, mobile menu", "Plain HTML, CSS and JavaScript"],
    priceId: checkout("TPL_PORTFOLIO"),
  },
  {
    id: "tpl-agency",
    name: "Agency",
    summary: "A studio website with an aurora hero, services, case study carousel, process and enquiry form.",
    price: 59,
    demo: "agency",
    files: ["agency-template.zip"],
    includes: ["Aurora hero and scroll-lit statement", "Swipeable case studies on mobile", "Plain HTML, CSS and JavaScript"],
    priceId: checkout("TPL_AGENCY"),
  },
  {
    id: "tpl-saas",
    name: "SaaS launch",
    summary: "A launch page for a new product: live dashboard preview, features, pricing, FAQ and a waitlist form.",
    price: 69,
    demo: "saas",
    files: ["saas-template.zip"],
    includes: ["Animated dashboard and bento features", "Monthly and yearly pricing toggle", "Plain HTML, CSS and JavaScript"],
    priceId: checkout("TPL_SAAS"),
  },
];

export type Bundle = Product & { featured?: boolean };

export const bundles: Bundle[] = [
  {
    id: "bundle",
    name: "All templates bundle",
    summary: "Every template in the catalog for one price, for your own projects.",
    price: 150,
    featured: true,
    files: ["portfolio-template.zip", "agency-template.zip", "saas-template.zip"],
    includes: ["All 3 templates as ZIP files", "Every new template released for 1 year", "Use on your own sites", "Setup guide in each ZIP"],
    priceId: checkout("BUNDLE"),
  },
  {
    id: "bundle-client",
    name: "Bundle with client license",
    summary: "The full bundle, plus the right to use the templates in paid work for your clients.",
    price: 249,
    files: ["portfolio-template.zip", "agency-template.zip", "saas-template.zip"],
    includes: ["Everything in the bundle", "Use in paid client projects", "Unlimited client sites", "Setup guide in each ZIP"],
    priceId: checkout("BUNDLE_CLIENT"),
  },
];

/* ───────── Mobile app designs ─────────
   Each app is sold on its own, the first three come as "buy 2, get the 3rd free", and everything as one pack.
   The ZIPs are built by scripts/build-app-zips.mjs. */
export const APP_PRICE = 79;

const APP_ZIPS: ZipName[] = ["fennec-app.zip", "msnack-app.zip", "wayfare-app.zip"];
const ALL_APP_ZIPS: ZipName[] = [...APP_ZIPS, "kora-app.zip", "stride-app.zip", "vela-app.zip"];
const TPL_ZIPS: ZipName[] = ["portfolio-template.zip", "agency-template.zip", "saas-template.zip"];

/** One product per app design, keyed by the app id in lib/apps.ts. */
export const appProducts: Record<AppId, { name: string; priceId?: string; files: ZipName[] }> = {
  bank: { name: "Fennec app design", priceId: checkout("APP_BANK"), files: ["fennec-app.zip"] },
  food: { name: "M Snack app design", priceId: checkout("APP_FOOD"), files: ["msnack-app.zip"] },
  flight: { name: "Wayfare app design", priceId: checkout("APP_FLIGHT"), files: ["wayfare-app.zip"] },
  kora: { name: "Kora app design", priceId: checkout("APP_AI"), files: ["kora-app.zip"] },
  stride: { name: "Stride app design", priceId: checkout("APP_FIT"), files: ["stride-app.zip"] },
  vela: { name: "Vela app design", priceId: checkout("APP_SHOP"), files: ["vela-app.zip"] },
};

export type AppOffer = {
  id: string;
  name: string;
  summary: string;
  price: number;
  /** Full price before the offer, shown struck through. */
  was?: number;
  includes: string[];
  priceId?: string;
  featured?: boolean;
  files: ZipName[];
};

export const appOffers: AppOffer[] = [
  {
    id: "app-single",
    name: "One app design",
    summary: "One finished mobile app design for iOS and Android: banking, food, flights, AI chat, fitness or fashion.",
    price: APP_PRICE,
    includes: ["Every screen and sheet, iOS and Android", "The code of every screen (HTML, CSS, JS)", "Use it to build your own app", "Pay once, no subscription"],
    files: [],
  },
  {
    id: "app-3for2",
    name: "Buy 2, get the 3rd free",
    summary: "All three app designs for the price of two: Fennec, M Snack and Wayfare.",
    price: APP_PRICE * 2,
    was: APP_PRICE * 3,
    includes: ["All 3 app designs, iOS and Android", "The code of every screen (HTML, CSS, JS)", "Use them to build your own apps", "Pay once, no subscription"],
    priceId: checkout("APPS_3FOR2"),
    files: APP_ZIPS,
  },
  {
    id: "app-all6",
    name: "All 6 app designs",
    summary: "Every app design for half price: Fennec, M Snack, Wayfare, Kora, Stride and Vela.",
    price: APP_PRICE * 3,
    was: APP_PRICE * 6,
    featured: true,
    includes: ["All 6 app designs, iOS and Android", "The code of every screen (HTML, CSS, JS)", "Use them to build your own apps", "Pay once, no subscription"],
    priceId: checkout("APPS_ALL6"),
    files: ALL_APP_ZIPS,
  },
  {
    id: "app-everything",
    name: "Apps and templates",
    summary: "Fennec, M Snack and Wayfare plus all the website templates, in one pack.",
    price: 279,
    includes: ["Fennec, M Snack and Wayfare app designs", "All website templates as ZIP files", "New templates released for 1 year", "Use in your own projects"],
    priceId: checkout("EVERYTHING"),
    files: [...APP_ZIPS, ...TPL_ZIPS],
  },
];

export const formatPrice = (p: { price: number }) => `$${p.price.toLocaleString("en-US")}`;
