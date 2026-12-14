import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: "/uploads/:folder/:filename",
        destination: "/api/uploads/:folder/:filename",
      },
    ];
  },
};

export default nextConfig;
