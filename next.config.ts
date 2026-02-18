import type { NextConfig } from 'next'
import path from 'path'

/**
 * turbopack.root tells Next.js 16 / Turbopack to treat the open-property/
 * directory as the project root, preventing it from climbing up to
 * D:\Property Management\ where the workspace-level package-lock.json lives.
 */
const nextConfig: NextConfig = {
  // 'standalone' bundles a self-contained Node server so Docker doesn't need
  // the full node_modules tree in the final image — keeps the image lean.
  output: 'standalone',
  turbopack: {
    root: path.resolve(__dirname),
  },
}

export default nextConfig
