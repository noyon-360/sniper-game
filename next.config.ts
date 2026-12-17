import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets the dev server be opened from other devices on the LAN (Next blocks
  // cross-origin dev resources by default, which leaves pages un-hydrated).
  allowedDevOrigins: ["192.168.0.118"],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
