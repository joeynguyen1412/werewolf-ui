import path from 'node:path';

// The app imports the registry source and component specs from the monorepo root.
const root = path.resolve(import.meta.dirname, '../..');
// The Pro library is a separate Next.js app (a multi-zone) deployed from the private repository with basePath /pro.
// This site only forwards /pro to it; no Pro code is in this repository. Without the origin, /pro falls back to the
// Pricing page, so local and preview builds keep a working link.
const proOrigin = process.env.WEREWOLF_PRO_ORIGIN?.replace(/\/$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: { root },
  outputFileTracingRoot: root,
  // /docs/installation.md and /vi/docs/installation.md are the Markdown routes under app/md.
  async rewrites() {
    return [
      { source: '/vi/:path+.md', destination: '/md/vi/:path+' },
      { source: '/:path+.md', destination: '/md/en/:path+' },
      ...(proOrigin
        ? [
            { source: '/pro', destination: `${proOrigin}/pro` },
            { source: '/pro/:path*', destination: `${proOrigin}/pro/:path*` },
          ]
        : []),
    ];
  },
  async redirects() {
    return [
      { source: '/playground', destination: '/components/button', permanent: true },
      { source: '/playground/:name', destination: '/components/:name', permanent: true },
      // The docs moved under /docs. Old links keep working, in both languages.
      { source: '/foundations/colors', destination: '/docs/foundations/colors', permanent: true },
      { source: '/tokens', destination: '/docs/tokens', permanent: true },
      { source: '/vi/foundations/colors', destination: '/vi/docs/foundations/colors', permanent: true },
      { source: '/vi/tokens', destination: '/vi/docs/tokens', permanent: true },
      // Pricing lives in the Pro library once it is connected (English at /pro, Vietnamese at /pro/vi); until then
      // /pro shows the Pricing page.
      ...(proOrigin
        ? [
            { source: '/pricing', destination: '/pro', permanent: false },
            { source: '/vi/pricing', destination: '/pro/vi', permanent: false },
          ]
        : [
            { source: '/pro', destination: '/pricing', permanent: false },
            { source: '/pro/vi', destination: '/vi/pricing', permanent: false },
          ]),
    ];
  },
};

export default nextConfig;
