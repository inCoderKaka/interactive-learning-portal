import type { NextConfig } from "next";
import { execSync } from "node:child_process";

/** Short id of the build, attached to feedback reports: the commit when known, else the build date. */
function buildId() {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  if (sha) return sha.slice(0, 7);
  try { return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); }
  catch { return `built-${new Date().toISOString().slice(0, 16)}`; }
}

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_APP_BUILD: buildId() },
  // the packed browser that takes pictures of sites (lib/server/camera.ts) is opened by path, so the build can't see it is needed
  outputFileTracingIncludes: { "/api/preview/shot": ["./node_modules/@sparticuz/chromium/bin/**/*"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
