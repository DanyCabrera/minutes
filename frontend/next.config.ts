import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdfkit", "@resvg/resvg-js"],
  allowedDevOrigins: ["169.254.249.100"],
};

export default nextConfig;
