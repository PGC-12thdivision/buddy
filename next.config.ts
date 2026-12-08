import type { NextConfig } from "next";

// Cache Components desactivado (plan.md, KTD1): casi todo BUDDY es por usuario y dinámico,
// y nunca se cachean datos de usuario con 'use cache'.
// Cabeceras básicas en todas las respuestas. Sin CSP completa: el script de tema va en línea
// (layout.tsx) y necesitaría nonce; aquí solo se impide incrustar la app en otra web.
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  typedRoutes: true,
  async headers() {
    return [{ source: "/(.*)", headers: SECURITY_HEADERS }];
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
