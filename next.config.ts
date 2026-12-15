import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The library's AI step compiles Tailwind class lists with the official compiler at runtime (no bundling).
  serverExternalPackages: ["tailwindcss"],
  // The download route reads the ZIPs at runtime, so make sure they ship with the deployment.
  outputFileTracingIncludes: {
    "/api/download": ["./private/zips/**/*"],
    "/api/files/zip": ["./private/zips/**/*"],
    "/api/mcp": ["./private/zips/**/*"],
    "/api/library/sync": ["./node_modules/tailwindcss/*.css"],
    "/admin/library": ["./node_modules/tailwindcss/*.css"],
  },
  // The Live edit backend is dev-only (404 in production) and reads the source tree: ship none of it.
  outputFileTracingExcludes: {
    "/api/dev-edit": ["./**/*"],
  },
  // Pages from the previous site that now live elsewhere.
  async redirects() {
    return [
      // The public store is hidden (2026-12-09): uniDev is now the studio. Temporary redirects, so the pages can come
      // back; the Polar products and /checkout/success (where Polar sends buyers) are untouched.
      { source: "/templates", destination: "/", permanent: false },
      { source: "/freebies", destination: "/", permanent: false },
      { source: "/category/:path*", destination: "/", permanent: false },
      { source: "/product/:path*", destination: "/", permanent: false },
      { source: "/cart", destination: "/", permanent: false },
      { source: "/checkout", destination: "/", permanent: false },
      { source: "/account/purchases", destination: "/account/downloads", permanent: false },
      { source: "/account/wishlist", destination: "/account/projects", permanent: false },
      { source: "/pricing", destination: "/#pricing", permanent: false },
      { source: "/apps", destination: "/#gallery", permanent: false },
      // The library is mobile-only (2026-12-15): web component browse pages are hidden, not deleted. Item pages
      // (/library/r/…) stay, because the Studio and the agent connector link to them for attribution.
      { source: "/library/mobile", destination: "/library", permanent: false },
      { source: "/library/search", destination: "/library", permanent: false },
      { source: "/library/collections/:path*", destination: "/library", permanent: false },
      { source: "/library/favorites", destination: "/library", permanent: false },
      { source: "/library/:category(ui-components|website-design|development|mobile-design|design-assets|ux-design)/:sub*", destination: "/library", permanent: false },
      // Template demos load their CSS and JS by relative path, so they must open at /demos/<name>/index.html.
      { source: "/demos/:name([^./]+)", destination: "/demos/:name/index.html", permanent: false },
    ];
  },
  // Mobile library effect demos (static Expo web export in public/motion-lab). The app's router reads the address
  // bar, so it must stay /motion-lab/<effect>, not /motion-lab/<effect>.html.
  async rewrites() {
    return [
      { source: "/motion-lab", destination: "/motion-lab/index.html" },
      { source: "/motion-lab/:effect([a-z0-9-]+)", destination: "/motion-lab/:effect.html" },
    ];
  },
};

export default nextConfig;
