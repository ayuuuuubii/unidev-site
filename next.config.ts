import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The download route reads the ZIPs at runtime, so make sure they ship with the deployment.
  outputFileTracingIncludes: {
    "/api/download": ["./private/zips/**/*"],
  },
};

export default nextConfig;
