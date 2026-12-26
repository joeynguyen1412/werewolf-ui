import type { Metadata } from "next"

import { BLOG_PATH, blogPostPath, blogSlugs } from "@/lib/blog"
import { localePath, markdownPath, type Lang } from "@/lib/i18n"
import { components, componentPath } from "@/lib/nav"
import { SITE_URL } from "@/lib/site-url.mjs"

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
  "/docs/interaction-testing",
  "/docs/foundations/colors",
  "/docs/typography",
  "/docs/iconography",
  "/docs/motion",
  "/docs/tokens",
  "/docs/cli",
  "/docs/troubleshooting",
  "/docs/changelog",
  "/docs/references",
  "/components",
  ...components.map((c) => componentPath(c.name)),
  BLOG_PATH,
  // Published posts only: a draft never reaches the sitemap, the .md routes or a build.
  ...blogSlugs({ drafts: false }).map(blogPostPath),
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

const OG_ALT = {
  en: "The design system built for Agent Experience.",
  vi: "Design system xây cho Agent Experience.",
} as const

/** Share image for one language. Absolute URL because a page outside the language layout has no metadataBase. */
export function ogShareImage(lang: Lang) {
  const vi = lang === "vi"
  const path = vi ? "/og/og-vi.png" : "/og/og-default.png"
  return {
    url: `${SITE_URL}${path}`,
    width: 1200,
    height: 630,
    alt: vi ? OG_ALT.vi : OG_ALT.en,
  }
}

export const OG_IMAGE = ogShareImage("en")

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
  const shareTitle = ogTitle ?? title
  const image = ogShareImage(lang)
  return {
    title,
    description,
    alternates: {
      canonical: localePath(lang, path),
      languages: languageAlternates(path),
      types: { "text/markdown": markdownPath(path, lang) },
    },
    openGraph: {
      title: shareTitle,
      description,
      locale: lang === "vi" ? "vi_VN" : "en_US",
      type: "website",
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [image.url],
    },
  }
}
