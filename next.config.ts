import type { NextConfig } from 'next'

// GitHub Pages serves the site from /silhouette; locally and in tests it is served from /.
const basePath = process.env.NEXT_BASE_PATH || undefined

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true, // so /animals/tiger/ is a folder with its own index.html
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath ?? '' },
}

export default nextConfig
