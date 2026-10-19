import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

// Served at mindsai.tech/ambassador-app (see src/lib/base-path.ts). Payload picks
// this up too: withPayload exposes it as NEXT_BASE_PATH, which prefixes its
// /api routes and the /admin panel.
const basePath = '/ambassador-app'

const nextConfig: NextConfig = {
  basePath,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  // Standalone output is only needed for the Docker image. It is opt-in because
  // tracing pnpm's symlinked node_modules fails with EPERM on Windows.
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  images: {
    remotePatterns: [
      { hostname: 'images.pexels.com', protocol: 'https' },
      { hostname: 'images.unsplash.com', protocol: 'https' },
      { hostname: 'ambassador.positivemindcare.com', protocol: 'https' },
      { hostname: 'mindsai.tech', protocol: 'https' },
      { hostname: 'www.mindsai.tech', protocol: 'https' },
      { hostname: 'localhost', protocol: 'http' },
    ],
  },
  webpack: (config) => {
    config.resolve.fallback = { fs: false, path: false }
    config.resolve.alias.canvas = false

    return config
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
}

export default withPayload(nextConfig)
