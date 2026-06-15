const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@bri/shared'],
  // Standalone output is for Docker/production only — enabling in dev corrupts .next chunks.
  ...(process.env.NODE_ENV === 'production'
    ? {
        output: 'standalone',
        outputFileTracingRoot: path.join(__dirname, '../../'),
      }
    : {}),
};

module.exports = nextConfig;
