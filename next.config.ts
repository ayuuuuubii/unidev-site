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
      // Template demos load their CSS and JS by relative path, so they must open at /demos/<name>/index.html.
      { source: "/demos/:name([^./]+)", destination: "/demos/:name/index.html", permanent: false },
    ];
  },
};

export default nextConfig;
