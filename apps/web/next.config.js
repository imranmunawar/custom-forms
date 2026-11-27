/** @type {import('next').NextConfig} */
const nextConfig = {
  // @wurqi/shared is pre-compiled to dist/; do not use transpilePackages (it resolves stale src/*.js).
  webpack: (config, { dev }) => {
    // Avoid stale chunk ids (e.g. "Cannot find module './573.js'") after HMR or build+dev overlap.
    if (dev) {
      config.cache = false;
    }
    return config;
  },
};

module.exports = nextConfig;