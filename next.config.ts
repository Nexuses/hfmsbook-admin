import path from 'path'
import type { NextConfig } from 'next'

const projectRoot = path.resolve(__dirname)

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // A package-lock.json in C:\Users\Ayan was making Next treat the whole home folder
  // as the workspace root. That watches unrelated files and forces endless Fast Refresh
  // full reloads. Pin tracing (and the inferred root) to this repo only.
  outputFileTracingRoot: projectRoot,
  webpack: (config, { dev }) => {
    if (dev) {
      config.watchOptions = {
        ...config.watchOptions,
        // Ignore noisy/non-source paths so HMR does not thrash.
        ignored: [
          '**/node_modules/**',
          '**/.git/**',
          '**/.next/**',
          '**/agent-transcripts/**',
          '**/terminals/**',
          '**/.cursor/**',
        ],
      }
    }
    return config
  },
}

export default nextConfig
