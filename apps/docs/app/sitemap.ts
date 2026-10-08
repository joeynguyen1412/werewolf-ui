import type { MetadataRoute } from "next"

import { locales, localePath } from "@/lib/i18n"
import { languageAlternates, sitePaths } from "@/lib/seo"
import { SITE_URL } from "@/lib/site-url.mjs"

export default function sitemap(): MetadataRoute.Sitemap {
  const absolute = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`
  return sitePaths().flatMap((path) =>
    locales.map((lang) => ({
      url: absolute(localePath(lang, path)) || SITE_URL,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(languageAlternates(path)).map(([k, v]) => [k, absolute(v) || SITE_URL])
        ),
      },
    }))
  )
}
