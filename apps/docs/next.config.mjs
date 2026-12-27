import path from 'node:path';

import { SITE_URL } from './lib/site-url.mjs';

// The app imports the registry source and component specs from the monorepo root.
const root = path.resolve(import.meta.dirname, '../..');
// The Pro library is a separate Next.js app (a multi-zone) deployed from the private repository with basePath /pro.
// This site only forwards /pro to it; no Pro code is in this repository. Without the origin, /pro falls back to the
// Pricing page, so local and preview builds keep a working link.
const proOrigin = process.env.WEREWOLF_PRO_ORIGIN?.replace(/\/$/, '');
const dev = process.env.NODE_ENV === 'development';

// Same policy as the Pro zone (werewolf-pro apps/preview/next.config.mjs). script-src keeps 'unsafe-inline': the App
// Router writes its own inline scripts into every page and the pages are prerendered, so a per-request nonce would force
// every page to render on demand. A hash for the prefs script alone would not help either: once a hash is listed,
// browsers ignore 'unsafe-inline' and block Next's scripts. The rest still blocks framing by other sites, plugins, base
// tag changes, foreign scripts and posts elsewhere.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://images.unsplash.com",
  "font-src 'self' data:",
  "connect-src 'self'",
  // The homepage and the library frame pages of this origin: /demo and the Pro zone under /pro.
  "frame-src 'self'",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(dev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  // preload only asks to be listed; the domain joins browser preload lists after a submission at hstspreload.org.
  ...(dev ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]),
];

// OpenNext applies the headers from next.config after the response is built, and a header set here replaces the one Next
// already set, it does not add to it (checked on opennextjs-cloudflare preview: a docs page answered "Vary: Accept" alone).
// Next sets these four names on pages, so a browser or CDN does not hand an RSC payload to a document request. Every Vary
// configured here repeats them.
export const NEXT_VARY = 'rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch';

// The root answers by language: proxy.ts rewrites agents and English readers to /en and redirects Vietnamese readers
// to /vi. A Vary set on a rewrite in proxy.ts does not reach the client, because the page response replaces it.
// The root sets it here: Next's four names, then what proxy.ts reads (VARY_LANG in proxy.ts).
export const ROOT_VARY = NEXT_VARY + ', Cookie, Accept-Language, Accept, User-Agent';

// A docs page answers HTML or Markdown at one URL: proxy.ts rewrites a request that asks for text/markdown to the page's
// Markdown route. A shared cache must key on Accept, and a Vary set on that rewrite does not reach the client, so both
// variants take it from here. Left out: the root (ROOT_VARY above), /pro and /vi/pro (the Pro zone and the Pro License
// Agreement keep their own answers), /ingest, /api, /_next and every path with a file extension.
export const ACCEPT_VARY_SOURCE = '/((?!pro$|pro/|vi/pro$|vi/pro/|ingest$|ingest/|api$|api/|_next/|.*\\..*).+)';

export const DOCS_VARY = NEXT_VARY + ', Accept';

// Agent discovery (RFC 8288). Every docs response points agents at llms.txt and the registry index, so an
// agent that enters on any page finds both without reading the HTML. "describedby" is the registered relation for a
// machine-readable description of the site and is what llms.txt guides recommend. "service-desc" (RFC 8631) is the
// registered relation for a machine-readable description of a service: the registry index lists every installable item.
// Both URLs are absolute on the production origin, like the sitemap and llms.txt links.
// Same paths as the security headers: /pro belongs to the Pro zone, /pro/license is served here.
export const LINK_HEADER = [
  `<${SITE_URL}/llms.txt>; rel="describedby"; type="text/plain"`,
  `<${SITE_URL}/r/registry.json>; rel="service-desc"; type="application/json"`,
].join(', ');
export const DOCS_HEADERS_SOURCE = '/((?!pro$|pro/(?!license$)).*)';

// Public URL of the Pro License Agreement, by language, and the internal route that renders it (app/[lang]/license).
// proxy.ts leaves paths under /pro and /vi alone, so these rewrites are the only step between the URL and the page.
export const LICENSE_REWRITES = [
  { source: '/pro/license', destination: '/en/license' },
  { source: '/vi/pro/license', destination: '/vi/license' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: { root },
  outputFileTracingRoot: root,
  // Every path except /pro, which the Pro zone answers with its own headers. Two CSP headers would both apply.
  // /pro/license is the exception: this site serves it, so it carries this site's headers.
  async headers() {
    return [
      { source: DOCS_HEADERS_SOURCE, headers: securityHeaders },
      { source: DOCS_HEADERS_SOURCE, headers: [{ key: 'Link', value: LINK_HEADER }] },
      { source: '/', headers: [{ key: 'Vary', value: ROOT_VARY }] },
      { source: ACCEPT_VARY_SOURCE, headers: [{ key: 'Vary', value: DOCS_VARY }] },
    ];
  },
  // /docs/installation.md and /vi/docs/installation.md are the Markdown routes under app/md.
  // The registry description (for the CLI and the local MCP server) is a route handler under app/api.
  // PostHog posts to /ingest/.../ with a trailing slash. A redirect would drop that body.
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return [
      { source: '/ingest/static/:path*', destination: 'https://eu-assets.i.posthog.com/static/:path*' },
      { source: '/ingest/:path*', destination: 'https://eu.i.posthog.com/:path*' },
      { source: '/.well-known/werewolf-registry.json', destination: '/api/registry-description' },
      // The blog's RSS feeds are a route handler under app/rss.
      { source: '/blog/rss.xml', destination: '/rss/en' },
      { source: '/vi/blog/rss.xml', destination: '/rss/vi' },
      { source: '/vi/:path+.md', destination: '/md/vi/:path+' },
      { source: '/:path+.md', destination: '/md/en/:path+' },
      // The Pro License Agreement is a page of this site that lives under /pro. These two come before the /pro zone
      // rules below, and the first matching rule wins, so the zone never receives them. The page folder is named
      // license because the Pro guard reserves path segments named pro for the private Pro repository.
      ...LICENSE_REWRITES,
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
            // The name of what /pro sells, as a short link to share.
            { source: '/templates', destination: '/pro', permanent: false },
            { source: '/vi/templates', destination: '/pro/vi', permanent: false },
          ]
        : [
            { source: '/pro', destination: '/pricing', permanent: false },
            { source: '/pro/vi', destination: '/vi/pricing', permanent: false },
            { source: '/templates', destination: '/pricing', permanent: false },
            { source: '/vi/templates', destination: '/vi/pricing', permanent: false },
          ]),
    ];
  },
};

export default nextConfig;
