import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Event images are hosted on Cloudinary; next/image refuses any host not listed here.
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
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
