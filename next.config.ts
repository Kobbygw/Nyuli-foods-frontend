import type { NextConfig } from "next";

const backendBaseUrl = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/api\/v1\/?$/, "");

let backendRemotePattern: { protocol: "https" | "http"; hostname: string } | null = null;
try {
  const parsed = new URL(backendBaseUrl);
  if (parsed.protocol === "https:" || parsed.protocol === "http:") {
    backendRemotePattern = {
      protocol: parsed.protocol === "https:" ? "https" : "http",
      hostname: parsed.hostname,
    };
  }
} catch {
  // Ignore malformed URL during static analysis
}

const cspDirectives = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https: " + backendBaseUrl,
  `connect-src 'self' ${backendBaseUrl}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co" },
      { protocol: "https", hostname: "**.amazonaws.com" },
      { protocol: "https", hostname: "nyulifoods.com" },
      { protocol: "https", hostname: "www.nyulifoods.com" },
      { protocol: "https", hostname: "nyuli.com" },
      { protocol: "https", hostname: "www.nyuli.com" },
      { protocol: "http", hostname: "localhost" },
      { protocol: "http", hostname: "127.0.0.1" },
      ...(backendRemotePattern ? [backendRemotePattern] : []),
    ],
  },
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: cspDirectives },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/static/:path*",
        destination: `${backendBaseUrl}/static/:path*`,
      },
    ];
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
