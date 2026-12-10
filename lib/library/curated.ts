import type { SearchParams } from "./data";

/** Curated collections: saved searches over the live library, so they grow with every sync. */
export type Curated = { slug: string; name: string; description: string; query: SearchParams };

export const CURATED: Curated[] = [
  { slug: "landing-page-sections", name: "Landing page sections", description: "Heroes, features, pricing, testimonials, CTAs and footers to assemble a landing page.", query: { sub: "website-sections", sort: "popular" } },
  { slug: "animated-react", name: "Animated React components", description: "Motion-driven React components: text effects, cursors, marquees, mockups and more.", query: { sub: "interactive-components", framework: "react" } },
  { slug: "backgrounds", name: "Backgrounds and patterns", description: "Animated backgrounds, grids, dots, beams and CSS patterns.", query: { sub: "backgrounds" } },
  { slug: "text-effects", name: "Text effects", description: "Typing, scrambling, gradient and animated text.", query: { sub: "text-effects" } },
  { slug: "dashboards", name: "SaaS dashboards", description: "Dashboard blocks and open-source admin templates.", query: { sub: "dashboards", sort: "popular" } },
  { slug: "website-templates", name: "Website templates", description: "Complete open-source website and landing page templates with live demos.", query: { category: "website-design", type: "template", sort: "popular" } },
  { slug: "mobile-ui", name: "Mobile UI", description: "React Native components, mobile UI kits and app templates.", query: { category: "mobile-design", sort: "popular" } },
  { slug: "vue-components", name: "Vue components", description: "shadcn-vue components and blocks plus popular Vue libraries.", query: { framework: "vue" } },
  { slug: "tailwind-html", name: "Copy-paste Tailwind HTML", description: "Plain HTML components styled with Tailwind CSS, with live previews.", query: { framework: "tailwind", sort: "popular" } },
  { slug: "auth-screens", name: "Sign-in and sign-up", description: "Login, register and password forms for web and mobile.", query: { sub: "authentication-forms" } },
  { slug: "design-systems", name: "Design systems", description: "Open-source design systems from product teams.", query: { sub: "design-systems", sort: "popular" } },
  { slug: "css-animations", name: "CSS animations", description: "Loaders and CSS animation libraries.", query: { q: "animation", framework: "html-css" } },
];

export const curatedBySlug = (slug: string) => CURATED.find((c) => c.slug === slug) ?? null;
