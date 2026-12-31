import type { NextConfig } from "next";

// Cache Components is off on purpose: every page is fixed at build time, and
// with it on, unknown project addresses answer 200 instead of 404.
const nextConfig: NextConfig = {
  // Builds a self-contained server in .next/standalone for your own machine.
  output: "standalone",
  // Hosts other than localhost that may open the dev server, separated by
  // commas. Next.js blocks the rest, which leaves the page without JavaScript.
  // Set DEV_ORIGINS in .env.local. It has no effect on the built site.
  allowedDevOrigins: process.env.DEV_ORIGINS?.split(",").map((host) => host.trim()),
};

export default nextConfig;
