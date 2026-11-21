import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Allow images from Supabase and Google (profile pictures)
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
    ],
  },

  // Prevent heavy server-only packages from being bundled into client or slow Webpack serialization
  serverExternalPackages: ['@react-pdf/renderer', 'pdfjs-dist', 'unpdf', 'canvas'],

  // Silence "Module not found" for optional heavy libs that only run server-side
  // and prevent disk cache lockups on macOS Desktop synced by iCloud Drive
  webpack: (config, { isServer, dev }) => {
    // In development mode, use memory cache to avoid writing/reading gigabytes of .pack files
    // to disk on iCloud-synced Desktop, which causes ETIMEDOUT and 10-minute compile times.
    if (dev) {
      config.cache = { type: 'memory' }
    }

    if (!isServer) {
      // unpdf uses Node.js canvas — exclude from client bundle
      config.resolve.fallback = {
        ...config.resolve.fallback,
        canvas: false,
        fs: false,
        path: false,
      }
    }
    return config
  },
}

export default nextConfig

