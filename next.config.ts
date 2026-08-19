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

  // Security headers (T3, FE): baseline OWASP untuk semua response halaman.
  // CSP sengaja TIDAK di sini - Next menginjeksi script inline sendiri dan
  // butuh infra nonce (opsi CSP disediakan Next: app router <NextScript>
  // dengan useNonce) -> dijadwalkan terpisah, X-Frame-Options jadi kontrol
  // clickjacking sampai CSP frame-ancestors aktif.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Anti MIME-sniffing (mis. file yang di-serve sebagai HTML)
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Clickjacking: halaman tidak boleh dirender di iframe
          { key: "X-Frame-Options", value: "DENY" },
          // Jangan bocorkan URL internal (token di query string) ke pihak ketiga
          { key: "Referrer-Policy", value: "no-referrer" },
          // Matikan fitur browser yang tidak dipakai aplikasi
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
          },
          // HSTS hanya production (HTTP lokal di dev; HSTS di dev mengunci
          // browser ke https dan merusak localhost) - sama dengan BE (helmet)
          ...(process.env.NODE_ENV === "production"
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000; includeSubDomains",
                },
              ]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
