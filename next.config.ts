import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Docker: `next build` gom server và các gói cần chạy vào .next/standalone (xem Dockerfile).
  output: "standalone",
};

export default nextConfig;
