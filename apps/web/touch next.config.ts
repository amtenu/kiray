import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    // Point to the monorepo root (where pnpm-workspace.yaml is)
    root: path.join(__dirname, "../.."),
  },
};

export default nextConfig;
