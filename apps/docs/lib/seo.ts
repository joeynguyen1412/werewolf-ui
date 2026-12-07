import type { Metadata } from "next"

import { localePath, markdownPath, type Lang } from "@/lib/i18n"
import { components, componentPath } from "@/lib/nav"

/** Every public page, without a language prefix. The sitemap lists each one in both languages. */
export const sitePaths = (): string[] => [
  "/",
  "/docs/introduction",
  "/docs/installation",
  "/docs/migration",
  "/docs/design-skill",
  "/docs/usage",
  "/docs/screen-patterns",
  "/docs/theming",
  "/docs/agents",
  "/docs/accessibility",
  "/docs/foundations/colors",
  "/docs/typography",
  "/docs/iconography",
  "/docs/tokens",
  "/docs/cli",
  "/docs/troubleshooting",
  "/docs/changelog",
  "/docs/references",
  "/components",
  ...components.map((c) => componentPath(c.name)),
  "/pricing",
  "/terms",
  "/privacy",
  "/pro/license",
]

/** Links to the same page in each language, and x-default pointing at English. */
export const languageAlternates = (path: string) => ({
  en: localePath("en", path),
  vi: localePath("vi", path),
  "x-default": localePath("en", path),
})

/** Default Open Graph and Twitter card image served from apps/docs/public/og.png. */
export const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "Werewolf UI: the design system built for agents.",
} as const

/**
 * Title, description and the alternate links for one page. The canonical URL is the page's own, so the Vietnamese
 * page never points at the English one (search engines would drop it).
 */
export function pageMetadata({
  lang,
  path,
  title,
  description,
  ogTitle,
}: {
  lang: Lang
  path: string
  title: string
  description?: string
  ogTitle?: string
}): Metadata {
  const socialTitle = ogTitle ?? title
  return {
    title,
    description,
    alternates: {
      canonical: localePath(lang, path),
      languages: languageAlternates(path),
      types: { "text/markdown": markdownPath(path, lang) },
    },
    openGraph: {
      title: socialTitle,
      description,
      locale: lang === "vi" ? "vi_VN" : "en_US",
      type: "website",
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [OG_IMAGE.url],
    },
  }
}
