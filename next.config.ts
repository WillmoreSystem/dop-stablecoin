import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel maneja automáticamente el output
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

export default nextConfig;
