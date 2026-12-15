import type { NextConfig } from "next";

const isMobileExport = process.env.NEXT_BUILD_MOBILE === "1";
const isStandalone = process.env.NEXT_BUILD_STANDALONE === "1";

const nextConfig: NextConfig = {
  ...(isMobileExport
    ? { output: "export" as const, trailingSlash: true }
    : isStandalone
    ? { output: "standalone" as const }
    : {}),
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
