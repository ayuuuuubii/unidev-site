import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The download route reads the ZIPs at runtime, so make sure they ship with the deployment.
  outputFileTracingIncludes: {
    "/api/download": ["./private/zips/**/*"],
    "/api/files/zip": ["./private/zips/**/*"],
    "/api/mcp": ["./private/zips/**/*"],
  },
  // Pages from the previous site that now live elsewhere.
  async redirects() {
    return [
      { source: "/pricing", destination: "/templates", permanent: true },
      { source: "/apps", destination: "/category/mobile-ui", permanent: true },
    ];
  },
};

export default nextConfig;
