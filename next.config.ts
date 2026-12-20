import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/symbology/*": ["./node_modules/@journey-to-code/symbology/{qr.js,style.js,symbology.wasm}"],
  },
  /* config options here */
  experimental: {
    agentFeedback: true,
    // Brand logos can be up to 2MB (SCRUM-14); the default Server Action limit is 1MB.
    serverActions: { bodySizeLimit: "3mb" },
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
