import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js 16 dev tools indicator renders as a circular "N" badge
  // in the bottom-left corner, which visually overlaps the sidebar
  // user block. It is dev-only; disable so the real avatar is visible.
  devIndicators: false,
};

export default nextConfig;
