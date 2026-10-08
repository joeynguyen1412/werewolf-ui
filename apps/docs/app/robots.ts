import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site-url.mjs";

// Every page is public; the line to the sitemap lets crawlers find both languages.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
