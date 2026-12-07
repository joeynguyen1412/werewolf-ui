import type { MetadataRoute } from "next"

import { locales, localePath } from "@/lib/i18n"
import { languageAlternates, sitePaths } from "@/lib/seo"
import lastmod from "@/lib/sitemap-lastmod.json"
import { lastModifiedFromMap } from "@/lib/sitemap-lastmod"
import { SITE_URL } from "@/lib/site-url.mjs"
import { proHref } from "@/lib/site-zone"

export default function sitemap(): MetadataRoute.Sitemap {
  const absolute = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`
  return sitePaths().flatMap((path) =>
    locales.map((lang) => {
      // The docs pricing route only redirects. The Pro pricing page is not in this repo, so omit lastmod.
      const listed = path === "/pricing" ? proHref(lang, "/pricing") : localePath(lang, path)
      const lastModified = path === "/pricing" ? undefined : lastModifiedFromMap(lastmod, path, lang)
      const alternates =
        path === "/pricing"
          ? { en: proHref("en", "/pricing"), vi: proHref("vi", "/pricing"), "x-default": proHref("en", "/pricing") }
          : languageAlternates(path)
      return {
        url: absolute(listed) || SITE_URL,
        ...(lastModified ? { lastModified } : {}),
        alternates: {
          languages: Object.fromEntries(
            Object.entries(alternates).map(([k, v]) => [k, absolute(v) || SITE_URL])
          ),
        },
      }
    })
  )
}
