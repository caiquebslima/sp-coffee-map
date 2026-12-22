import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Room for one photo, already shrunk by the browser (default is 1 MB).
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  cacheLife: {
    // Public data: refreshed once a day (cron) or on demand via cacheTag("content").
    daily: { stale: 60 * 60, revalidate: 60 * 60 * 24, expire: 60 * 60 * 24 * 2 },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
        ],
      },
    ];
  },
};

export default nextConfig;
