// Every public page as a Doc, by its path without a language prefix. The Markdown routes, llms.txt and the Copy page
// button all read this.
import { BLOG_PATH, blogIndexDoc, blogPostDoc } from "@/lib/blog"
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
import { LEGAL_PATHS, legalDoc } from "@/lib/legal"
import { proHref } from "@/lib/site-zone"
import { nativeStatusText } from "@/lib/native-page"
import { SPECS } from "@/lib/specs"
import { readTokenValues } from "@/lib/token-values"

function comingSoonPricing(lang: Lang): Doc {
  const dict = getDictionary(lang)
  const text = dict.comingSoon
  const content = text.pricing
  const blocks = [
    { type: "p" as const, text: content.body },
    {
      type: "p" as const,
      text: `[${dict.legal.pricing}](${SITE_URL}${proHref(lang, "/pricing")})`,
    },
  ]
  return {
    path: "/pricing",
    title: content.title,
    description: content.body,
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
  if (clean === "/pricing") return comingSoonPricing(lang)
  for (const page of ["terms", "privacy", "license"] as const) if (clean === LEGAL_PATHS[page]) return legalDoc(page, lang)
  if (clean === "/components") return componentsIndexDoc(lang)
  if (clean === BLOG_PATH) return blogIndexDoc(lang)
  if (clean === "/docs/foundations/colors") return colorsDoc(lang, readTokenValues("dark"), readTokenValues("light"))
  if (clean === "/docs/tokens") return tokensDoc(lang, readTokenValues("dark"), readTokenValues("light"))
  const [, area, slug, ...rest] = clean.split("/")
  if (rest.length) return null
  if (area === "docs" && isDocSlug(slug)) return loadDoc(slug, lang)
  if (area === "components" && slug && SPECS[slug]) return componentDocFor(SPECS[slug], lang)
  if (area === BLOG_PATH.slice(1) && slug) return blogPostDoc(slug, lang)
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
] as const

export const LLMS_OPENING =
  "Werewolf: an agent-ready design system built for Agent Experience (AX). Semantic tokens, JSON component specs, React/SwiftUI/Compose components, design rules and an offline MCP server. Each link below is a Markdown version of a docs page."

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

/**
 * /llms-full.txt: English only. The Markdown of every page /llms.txt lists, docs first and then components, in the same
 * order, each preceded by its source URL and separated by a rule. It reads the same Markdown the .md routes serve, so
 * the two never drift. Home, pricing, legal and every Vietnamese page stay out.
 */
export const LLMS_FULL_OPENING =
  "Werewolf: an agent-ready design system built for Agent Experience (AX). Semantic tokens, JSON component specs, React/SwiftUI/Compose components, design rules and an offline MCP server. Below is the full text of every docs page and component page, each as Markdown."

export function llmsFullTxt(): string {
  const paths = [...LLMS_DOCS, ...components.map((c) => `/components/${c.name}`)]
  const pages = paths.map((path) => `Source: ${SITE_URL}${markdownPath(path, "en")}\n\n${markdownFor(path, "en")!.trim()}`)
  return ["# Werewolf", "", `> ${LLMS_FULL_OPENING}`, "", pages.join("\n\n---\n\n"), ""].join("\n")
}

export { DOC_SLUGS, markdownPath }
