/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export so it can be hosted on GitHub Pages.
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  // GitHub Pages project sites serve from /<repo>.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
  assetPrefix: process.env.NEXT_PUBLIC_BASE_PATH || '',
  reactStrictMode: true,
};

module.exports = nextConfig;
