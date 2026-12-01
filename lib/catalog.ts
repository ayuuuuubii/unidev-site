// Product catalog for uniDev: ready-made website templates sold as downloadable ZIP files.
// Each product reads its Paddle price ID from an env var, so sandbox and live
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
  files: ("portfolio-template.zip" | "agency-template.zip" | "saas-template.zip")[];
};

const env = (key: string) => process.env[key] || undefined;

export const templates: Product[] = [
  {
    id: "tpl-portfolio",
    name: "Portfolio",
    summary: "A bold personal site for designers, developers and creators: work index, about, testimonials and contact.",
    price: 39,
    demo: "portfolio",
    files: ["portfolio-template.zip"],
    includes: ["Animated hero and project hover previews", "Light and dark themes, mobile menu", "Plain HTML, CSS and JavaScript"],
    priceId: env("NEXT_PUBLIC_PADDLE_PRICE_TPL_PORTFOLIO"),
  },
  {
    id: "tpl-agency",
    name: "Agency",
    summary: "A studio website with an aurora hero, services, case study carousel, process and enquiry form.",
    price: 59,
    demo: "agency",
    files: ["agency-template.zip"],
    includes: ["Aurora hero and scroll-lit statement", "Swipeable case studies on mobile", "Plain HTML, CSS and JavaScript"],
    priceId: env("NEXT_PUBLIC_PADDLE_PRICE_TPL_AGENCY"),
  },
  {
    id: "tpl-saas",
    name: "SaaS launch",
    summary: "A launch page for a new product: live dashboard preview, features, pricing, FAQ and a waitlist form.",
    price: 69,
    demo: "saas",
    files: ["saas-template.zip"],
    includes: ["Animated dashboard and bento features", "Monthly and yearly pricing toggle", "Plain HTML, CSS and JavaScript"],
    priceId: env("NEXT_PUBLIC_PADDLE_PRICE_TPL_SAAS"),
  },
];

export type Bundle = Product & { featured?: boolean };

export const bundles: Bundle[] = [
  {
    id: "bundle",
    name: "All templates bundle",
    summary: "Every template in the catalog for one price, for your own projects.",
    price: 129,
    featured: true,
    files: ["portfolio-template.zip", "agency-template.zip", "saas-template.zip"],
    includes: ["All 3 templates as ZIP files", "Every new template added later", "Use on your own sites", "Setup guide in each ZIP"],
    priceId: env("NEXT_PUBLIC_PADDLE_PRICE_BUNDLE"),
  },
  {
    id: "bundle-client",
    name: "Bundle with client license",
    summary: "The full bundle, plus the right to use the templates in paid work for your clients.",
    price: 249,
    files: ["portfolio-template.zip", "agency-template.zip", "saas-template.zip"],
    includes: ["Everything in the bundle", "Use in paid client projects", "Unlimited client sites", "Setup guide in each ZIP"],
    priceId: env("NEXT_PUBLIC_PADDLE_PRICE_BUNDLE_CLIENT"),
  },
];

export const formatPrice = (p: { price: number }) => `$${p.price.toLocaleString("en-US")}`;
