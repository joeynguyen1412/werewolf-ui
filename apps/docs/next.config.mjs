import path from 'node:path';

// The app imports the registry source and component specs from the monorepo root.
const root = path.resolve(import.meta.dirname, '../..');

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: { root },
  outputFileTracingRoot: root,
  async redirects() {
    return [
      { source: '/playground', destination: '/components/button', permanent: true },
      { source: '/playground/:name', destination: '/components/:name', permanent: true },
    ];
  },
};

export default nextConfig;
