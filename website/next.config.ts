import type { NextConfig } from "next";

// Hostnames allowed to load dev-only assets when `npm run dev:lan` is opened
// from another machine, e.g. DEV_ORIGINS=10.10.10.5 in .env.development.local.
const devOrigins = (process.env.DEV_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  allowedDevOrigins: devOrigins,
  cacheComponents: true,
  experimental: {
    // Unmatched URLs render app/global-not-found.tsx (bilingual): app/[lang] is the only root layout,
    // and src/proxy.ts sends unknown addresses there before a language is known.
    globalNotFound: true,
  },
  partialPrefetching: true,
  // Product footage in public/media has versioned file names (sentinel-demo-v1-*),
  // so browsers may keep it; a new recording gets a new name.
  async headers() {
    return [
      {
        source: "/media/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  images: {
    // Dashboard screenshots contain small UI text, so allow a higher quality step.
    qualities: [75, 90],
  },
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
