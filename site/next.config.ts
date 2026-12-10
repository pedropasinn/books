import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // A mídia vai para Workers Static Assets, separada do JavaScript do servidor.
  outputFileTracingExcludes: { "/*": ["./content/**/*"] },
  images: { unoptimized: true, localPatterns: [] },
};

export default nextConfig;
