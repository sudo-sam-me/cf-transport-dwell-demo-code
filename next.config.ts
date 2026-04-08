import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  /* config options here */
  
  // Webpack configuration (used when --webpack flag is passed)
  webpack: (config, { dir }) => {
    // Ensure module resolution uses the project directory, not parent directories
    // This prevents "Can't resolve" errors when the resolver looks in wrong locations
    config.resolve.modules = [
      path.resolve(dir, "node_modules"),
      ...(config.resolve.modules || []),
    ];
    return config;
  },
  
  // Turbopack configuration (Next.js 16 uses Turbopack by default)
  // Empty config silences the warning - Turbopack handles module resolution correctly by default
  turbopack: {},
};

export default nextConfig;
