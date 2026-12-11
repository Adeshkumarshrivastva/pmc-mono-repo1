import type { NextConfig } from "next";

// Served at mindsai.tech/hrms-app and positivemindcare.com/hrms-app (nginx passes the prefix through intact).
const basePath = "/hrms-app";

const nextConfig: NextConfig = {
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // Standalone output is only needed for the Docker image (tracing pnpm's symlinks fails with EPERM on Windows).
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // Lets a second build/start (e.g. for testing) use its own folder instead of the running dev server's.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Lets phones on the office Wi-Fi open the dev server via the laptop's LAN IP (see "dev:lan").
  allowedDevOrigins: ["192.168.1.7"],
};

export default nextConfig;
