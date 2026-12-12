import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Let phones on the same Wi-Fi open the dev server (see README → Testing on a phone).
  allowedDevOrigins: ["192.168.*.*"],
};

export default nextConfig;
