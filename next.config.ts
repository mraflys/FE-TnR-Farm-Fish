import type { NextConfig } from "next";
import { BACKEND_URL } from "./src/lib/constants";

const nextConfig: NextConfig = {
  // Proxy semua request /api ke backend NestJS (BE port 4000)
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
