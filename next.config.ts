import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/donations", destination: "/api/donations" },
      { source: "/donations/:uuid", destination: "/api/donations/:uuid" },
      {
        source: "/donations/:uuid/status",
        destination: "/api/donations/:uuid/status",
      },
    ];
  },
};

export default nextConfig;
