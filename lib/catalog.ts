// Product catalog for uniDev.
// Prices are placeholders until the real Paddle products exist.
// Each product reads its Paddle price ID from an env var, so sandbox and live
// IDs can be swapped without touching code (see .env.example).

export type ProductKind = "template" | "app" | "automation";

export type Product = {
  id: string;
  kind: ProductKind;
  name: string;
  summary: string;
  price: number; // USD, one-time unless `per` is set
  per?: "month";
  includes: string[];
  priceId?: string;
  /** Client license: use the product for paid client work (resell, white-label). */
  clientPrice?: number;
  clientPriceId?: string;
};

const env = (key: string) => process.env[key] || undefined;

export const templates: Product[] = [
  {
    id: "tpl-store",
    kind: "template",
    name: "Store",
    summary: "Online shop with product pages, cart and checkout pages.",
    price: 79,
    includes: ["Home, shop, product, cart", "Mobile-first layout", "Full source as a ZIP"],
    priceId: env("NEXT_PUBLIC_PADDLE_PRICE_TPL_STORE"),
  },
  {
    id: "tpl-restaurant",
    kind: "template",
    name: "Restaurant",
    summary: "Menu, online ordering form and opening hours.",
    price: 59,
    includes: ["Menu with categories", "Order form", "Full source as a ZIP"],
    priceId: env("NEXT_PUBLIC_PADDLE_PRICE_TPL_RESTAURANT"),
  },
  {
    id: "tpl-agency",
    kind: "template",
    name: "Agency",
    summary: "Services, case studies and a contact form for studios.",
    price: 59,
    includes: ["Case study pages", "Contact form", "Full source as a ZIP"],
    priceId: env("NEXT_PUBLIC_PADDLE_PRICE_TPL_AGENCY"),
  },
  {
    id: "tpl-saas",
    kind: "template",
    name: "SaaS launch",
    summary: "Landing page with pricing, FAQ and a waitlist.",
    price: 69,
    includes: ["Pricing and FAQ", "Waitlist form", "Full source as a ZIP"],
    priceId: env("NEXT_PUBLIC_PADDLE_PRICE_TPL_SAAS"),
  },
  {
    id: "tpl-realestate",
    kind: "template",
    name: "Real estate",
    summary: "Listings with filters, property pages and visit requests.",
    price: 79,
    includes: ["Listing filters", "Property pages", "Full source as a ZIP"],
    priceId: env("NEXT_PUBLIC_PADDLE_PRICE_TPL_REALESTATE"),
  },
  {
    id: "tpl-portfolio",
    kind: "template",
    name: "Portfolio",
    summary: "Work grid and about page for freelancers and creators.",
    price: 39,
    includes: ["Project grid", "About and contact", "Full source as a ZIP"],
    priceId: env("NEXT_PUBLIC_PADDLE_PRICE_TPL_PORTFOLIO"),
  },
];

export const plans: Product[] = [
  {
    id: "plan-template",
    kind: "template",
    name: "Website template",
    summary: "One finished site. Download the ZIP and host it anywhere.",
    price: 39,
    clientPrice: 89,
    includes: [
      "Complete source code as a ZIP",
      "No monthly platform fee",
      "Free updates for 12 months",
      "Setup guide included",
    ],
  },
  {
    id: "plan-app",
    kind: "app",
    name: "Web app",
    summary: "A working business app, set up with your brand and data.",
    price: 490,
    includes: [
      "Dashboard, admin and customer portal",
      "Deployed on your domain",
      "Your logo, colors and content",
      "30 days of support",
    ],
    priceId: env("NEXT_PUBLIC_PADDLE_PRICE_APP"),
    clientPrice: 990,
    clientPriceId: env("NEXT_PUBLIC_PADDLE_PRICE_APP_CLIENT"),
  },
  {
    id: "plan-automation",
    kind: "automation",
    name: "Automation system",
    summary: "Workflows that move orders, leads and messages for you.",
    price: 290,
    includes: [
      "Up to 5 connected workflows",
      "Works with the tools you already use",
      "Monitoring and error alerts",
      "30 days of support",
    ],
    priceId: env("NEXT_PUBLIC_PADDLE_PRICE_AUTOMATION"),
    clientPrice: 590,
    clientPriceId: env("NEXT_PUBLIC_PADDLE_PRICE_AUTOMATION_CLIENT"),
  },
];

export const automations = [
  { title: "New order → invoice", detail: "Each paid order creates an invoice and emails it to the customer." },
  { title: "Lead → CRM → alert", detail: "Form leads land in your CRM and your team gets a message." },
  { title: "Abandoned cart follow-up", detail: "Customers who leave the cart get a reminder an hour later." },
  { title: "Low stock warning", detail: "You get notified before a product runs out." },
  { title: "Weekly sales report", detail: "Every Monday, a summary of last week's sales lands in your inbox." },
  { title: "WhatsApp order updates", detail: "Customers get a message when their order ships." },
];

export const formatPrice = (p: Product) =>
  `$${p.price.toLocaleString("en-US")}${p.per ? `/${p.per}` : ""}`;
