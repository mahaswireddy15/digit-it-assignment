import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Stops Next.js picking a parent folder that happens to contain a lockfile.
  turbopack: { root: process.cwd() },
  // Uploaded files may be up to 4 MB (see lib/files.ts); the rest is form overhead.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
};

export default nextConfig;
