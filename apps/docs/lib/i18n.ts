// English lives at the root and Vietnamese under /vi. The registry files, tokens.css and llms.txt have no prefix.
export const locales = ["en", "vi"] as const
export type Lang = (typeof locales)[number]
export const defaultLang: Lang = "en"

export const LANG_COOKIE = "werewolf-lang"

const YEAR = 60 * 60 * 24 * 365

export function writeLangCookie(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${YEAR}; samesite=lax`
}

export const isLang = (value: string | undefined): value is Lang => locales.includes(value as Lang)

/** "/docs/tokens" -> "/docs/tokens" (en) or "/vi/docs/tokens" (vi). "/" -> "/" or "/vi". */
export function localePath(lang: Lang, path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`
  if (lang === defaultLang) return clean
  return clean === "/" ? `/${lang}` : `/${lang}${clean}`
}

/** The language a public pathname is in, and the same page without the prefix. */
export function parsePathname(pathname: string): { lang: Lang; path: string } {
  const [, first, ...rest] = pathname.split("/")
  if (first !== defaultLang && isLang(first)) return { lang: first, path: `/${rest.join("/")}` }
  return { lang: defaultLang, path: pathname || "/" }
}

/**
 * The Pro library (another app, served at /pro) in a language: "/pro" (en) or "/pro/vi" (vi). Its language follows
 * the base path, so it is /pro/vi, never /vi/pro.
 */
export const proPath = (lang: Lang) => (lang === defaultLang ? "/pro" : `/pro/${lang}`)

export const otherLang =(lang: Lang): Lang => (lang === "en" ? "vi" : "en")

/** URL path of a page's Markdown version: the page path plus .md. The home page is /index.md. */
export const markdownPath = (path: string, lang: Lang) => (path === "/" ? localePath(lang, "/index.md") : `${localePath(lang, path)}.md`)
