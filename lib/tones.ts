// A soft background tone per product, taken from each design's own palette, for cards and phone stages.
const TONES: Record<string, string> = {
  "vela-fashion-shop-app": "#efe6da",
  "kora-ai-assistant-app": "#e6e1fb",
  "stride-fitness-app": "#e4f4c3",
  "fennec-banking-app": "#dfe7fb",
  "m-snack-food-delivery-app": "#fbe6d6",
  "wayfare-flight-booking-app": "#fbefc9",
  "saas-launch-landing-page": "#e8ecf6",
  "agency-studio-landing-page": "#efe9f7",
  "portfolio-landing-page": "#f1efe8",
  "maison-furniture-store": "#efe8df",
  "lumen-skincare-shop": "#f6e9e4",
  "pulse-analytics-dashboard": "#e5ebfa",
  "ledger-finance-dashboard": "#e2f1ea",
  "launch-free-landing-page": "#eaf3fb",
  "mini-admin-free-dashboard": "#eeeeea",
};

export const toneOf = (slug: string) => TONES[slug] ?? "#f5f5f1";

export const CATEGORY_TONE: Record<string, string> = {
  "e-commerce": "#f3e9dd",
  "landing-pages": "#e8ecf6",
  dashboards: "#e5ebfa",
  "mobile-ui": "#e4f2c4",
};
