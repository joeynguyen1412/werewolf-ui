import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site-url.mjs";

// The second sitemap is the Pro app. Private Pro account routes stay out of the index.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/pro/account",
        "/pro/login",
        "/pro/checkout",
        "/pro/device",
        "/pro/thanks",
        "/pro/vi/account",
        "/pro/vi/login",
        "/pro/vi/checkout",
        "/pro/vi/device",
        "/pro/vi/thanks",
        "/pro/api/",
        "/pro/render/",
        "/pro/r/",
      ],
    },
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/pro/sitemap.xml`],
  };
}
