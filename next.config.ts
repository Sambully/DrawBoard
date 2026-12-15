import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page here reads live project data from Postgres, so there is nothing
  // to cache at build time. Cache Components also forbids `export const
  // dynamic`, which is the clearer way to say "always render fresh".
  cacheComponents: false,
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
