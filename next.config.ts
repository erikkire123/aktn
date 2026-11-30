import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const nextConfig: NextConfig = {
  // One switch: SITE_MODE=public unlocks the storefront (also readable in the browser).
  env: { NEXT_PUBLIC_SITE_MODE: process.env.SITE_MODE ?? "private" },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.discordapp.com" },
      ...(supabaseHost ? [{ protocol: "https" as const, hostname: supabaseHost }] : []),
    ],
  },
  async redirects() {
    return [
      { source: "/how-to-buy", destination: "/info#how-to-buy", permanent: true },
      { source: "/payments", destination: "/info#payments", permanent: true },
      { source: "/rules", destination: "/info#rules", permanent: true },
      { source: "/sell", destination: "/info#sell", permanent: true },
      { source: "/shop", destination: "/marketplace", permanent: false },
    ];
  },
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
  },
};

export default nextConfig;
