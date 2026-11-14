// Every public page as a Doc, by its path without a language prefix. The Markdown routes, llms.txt and the Copy page
// button all read this.
import { getDictionary } from "@/lib/dictionaries"
import { DOC_SLUGS, isDocSlug, loadDoc } from "@/lib/docs"
import { homeDoc } from "@/lib/docs/home"
import { docToMarkdown } from "@/lib/docs/markdown"
import { colorsDoc, componentDocFor, componentsIndexDoc, tokensDoc } from "@/lib/docs/reference"
import type { Doc } from "@/lib/docs/types"
import { markdownPath, type Lang } from "@/lib/i18n"
import { dependencyCountFor, dependencySummary } from "@/lib/dependency-counts"
import { components, firstSentence } from "@/lib/nav"
import { SITE_URL } from "@/lib/site-url.mjs"
import { LICENSE_URL } from "@/lib/site-links"
import { proHref } from "@/lib/site-zone"
import { nativeStatusText } from "@/lib/native-page"
import { SPECS } from "@/lib/specs"
import { readTokenValues } from "@/lib/token-values"

function legalLink(lang: Lang, dict: ReturnType<typeof getDictionary>, id: string): string {
  if (id === "mit") return ` [${dict.footer.license}](${LICENSE_URL})`
  if (id === "price") return ` [${dict.legal.pricing}](${SITE_URL}${proHref(lang, "/pricing")})`
  return ""
}

function legalDoc(lang: Lang, page: "terms" | "privacy"): Doc {
  const dict = getDictionary(lang)
  const title = page === "terms" ? dict.legal.termsTitle : dict.legal.privacyTitle
  const sections = page === "terms" ? dict.legal.terms : dict.legal.privacy
  return {
    path: `/${page}`,
    title,
    description: sections[0]?.body ?? title,
    intro: dict.legal.updated,
    sections: sections.map((section) => ({
      id: section.id,
      title: section.title,
      blocks: [{ type: "p" as const, text: section.body + legalLink(lang, dict, section.id) }],
    })),
  }
}

function comingSoon(lang: Lang, page: "features" | "pricing"): Doc {
  const dict = getDictionary(lang)
  const text = dict.comingSoon
  const content = page === "features" ? text.features : text.pricing
  const blocks =
    "items" in content
      ? [
          { type: "p" as const, text: content.intro },
          { type: "list" as const, items: content.items },
          { type: "p" as const, text: content.closing },
          {
            type: "p" as const,
            text: `[${text.browseComponents}](/components)`,
          },
        ]
      : [
          { type: "p" as const, text: content.body },
          {
            type: "p" as const,
            text: `[${dict.legal.pricing}](${SITE_URL}${proHref(lang, "/pricing")})`,
          },
        ]
  return {
    path: `/${page}`,
    title: content.title,
    description: "intro" in content ? content.intro : content.body,
    intro: text.badge,
    sections: [{ id: "coming-soon", title: content.title, blocks }],
  }
}

/** The page at `path`, or null when there is none. Reads the token build, so call it on the server. */
export function docFor(path: string, lang: Lang): Doc | null {
  const clean = path.replace(/\/+$/, "") || "/"
  if (clean === "/")
    return homeDoc(lang, {
      getStarted: getDictionary(lang).header.getStarted,
    })
  if (clean === "/features" || clean === "/pricing") return comingSoon(lang, clean.slice(1) as "features" | "pricing")
  if (clean === "/terms" || clean === "/privacy") return legalDoc(lang, clean.slice(1) as "terms" | "privacy")
  if (clean === "/components") return componentsIndexDoc(lang)
  if (clean === "/docs/foundations/colors") return colorsDoc(lang, readTokenValues("dark"), readTokenValues("light"))
  if (clean === "/docs/tokens") return tokensDoc(lang, readTokenValues("dark"), readTokenValues("light"))
  const [, area, slug, ...rest] = clean.split("/")
  if (rest.length) return null
  if (area === "docs" && isDocSlug(slug)) return loadDoc(slug, lang)
  if (area === "components" && slug && SPECS[slug]) return componentDocFor(SPECS[slug], lang)
  return null
}

/** Links to site pages point at the Markdown version of that page, in the same language. Files keep their path. */
export const absoluteLinks = (markdown: string, lang: Lang) =>
  markdown.replace(/\]\((\/[^)#\s]*)\)/g, (_, href: string) => {
    const target = /\.[a-z0-9]+$/i.test(href) ? href : markdownPath(href, lang)
    return `](${SITE_URL}${target})`
  })

export const markdownFor = (path: string, lang: Lang): string | null => {
  const doc = docFor(path, lang)
  return doc ? absoluteLinks(docToMarkdown(doc), lang) : null
}

/** The page path a Markdown request means: /index.md is the home page. */
export const pathFromMarkdown = (segments: string[]): string => {
  const path = `/${segments.join("/")}`
  return path === "/index" ? "/" : path
}

/** Docs in the order llms.txt lists them. */
export const LLMS_DOCS = [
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
] as const

export const LLMS_OPENING =
  "Werewolf: design tokens and React components for AI coding agents. Each link below is a Markdown version of a docs page."

/** /llms.txt: English only. Docs, then components, each a title, the .md URL and the first sentence; components add their dependency counts. */
export function llmsTxt(): string {
  const line = (title: string, path: string, sentence: string) =>
    `- [${title}](${SITE_URL}${markdownPath(path, "en")}): ${sentence}`
  const docs = LLMS_DOCS.map((path) => {
    const doc = docFor(path, "en")!
    return line(doc.title, path, firstSentence(doc.description))
  })
  const parts = components.map((c) => {
    const spec = SPECS[c.name]
    const status = spec ? nativeStatusText(spec, "en") : ""
    const sentence = `${firstSentence(c.description)} ${dependencySummary(dependencyCountFor(c.name))}${status ? ` ${status}` : ""}`
    return line(c.title, `/components/${c.name}`, sentence)
  })
  return [
    "# Werewolf",
    "",
    `> ${LLMS_OPENING}`,
    "",
    "## Docs",
    "",
    ...docs,
    "",
    "## Components",
    "",
    ...parts,
    "",
  ].join("\n")
}

export { DOC_SLUGS, markdownPath }
