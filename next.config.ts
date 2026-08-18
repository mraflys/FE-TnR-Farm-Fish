import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Proxy semua request /api ke backend NestJS (BE port 4000)
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.BACKEND_URL ?? "http://localhost:4000"}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
