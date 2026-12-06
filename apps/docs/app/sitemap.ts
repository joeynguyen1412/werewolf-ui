import type { MetadataRoute } from "next"

import { locales, localePath } from "@/lib/i18n"
import { languageAlternates, sitePaths } from "@/lib/seo"
import lastmod from "@/lib/sitemap-lastmod.json"
import { lastModifiedFromMap } from "@/lib/sitemap-lastmod"
import { SITE_URL } from "@/lib/site-url.mjs"
import { proHref } from "@/lib/site-zone"

export default function sitemap(): MetadataRoute.Sitemap {
  const absolute = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`
  return sitePaths().flatMap((path) => {
    // /pricing and /vi/pricing 307 to /pro. List the live Pro URLs instead.
    const localized = (lang: (typeof locales)[number]) =>
      path === "/pricing" ? proHref(lang, "/pricing") : localePath(lang, path)
    const alternates =
      path === "/pricing"
        ? { en: proHref("en", "/pricing"), vi: proHref("vi", "/pricing"), "x-default": proHref("en", "/pricing") }
        : languageAlternates(path)
    return locales.map((lang) => {
      const lastModified = lastModifiedFromMap(lastmod, path, lang)
      return {
        url: absolute(localized(lang)) || SITE_URL,
        ...(lastModified ? { lastModified } : {}),
        alternates: {
          languages: Object.fromEntries(
            Object.entries(alternates).map(([k, v]) => [k, absolute(v) || SITE_URL])
          ),
        },
      }
    })
  })
}
