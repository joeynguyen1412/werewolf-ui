import { getDictionary } from "@/lib/dictionaries"
import { loadDoc } from "@/lib/docs"
import { CLI_VERSION } from "@/lib/docs/release"
import type { Block, DocSection } from "@/lib/docs/types"
import { localePath, type Lang } from "@/lib/i18n"
import { SITE_URL } from "@/lib/site-url.mjs"

export const DOCS_INDEX_PATH = "/docs/installation"
export const COMPONENTS_INDEX_PATH = "/components"

const ORGANIZATION_ID = `${SITE_URL}/#organization`
const WEBSITE_ID = `${SITE_URL}/#website`
const SOFTWARE_ID = `${SITE_URL}/#software`

export const absoluteUrl = (lang: Lang, path: string): string => {
  const loc = localePath(lang, path)
  return loc === "/" ? SITE_URL : `${SITE_URL}${loc}`
}

// Replace "<" because otherwise the HTML parser would close the script tag early.
export const stringifyJsonLd = (data: unknown): string => JSON.stringify(data).replace(/</g, "\\u003c")

export type BreadcrumbCrumb = { name: string; path: string }

const listItem = (lang: Lang, crumb: BreadcrumbCrumb, position: number) => ({
  "@type": "ListItem" as const,
  position,
  name: crumb.name,
  item: absoluteUrl(lang, crumb.path),
})

export const breadcrumbList = (lang: Lang, crumbs: BreadcrumbCrumb[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((crumb, i) => listItem(lang, crumb, i + 1)),
})

const homeCrumb = (): BreadcrumbCrumb => ({ name: "Werewolf", path: "/" })

export const docsBreadcrumbs = (lang: Lang, path: string, title: string): BreadcrumbCrumb[] => {
  const crumbs: BreadcrumbCrumb[] = [homeCrumb()]
  if (path !== DOCS_INDEX_PATH) {
    crumbs.push({ name: getDictionary(lang).header.docs, path: DOCS_INDEX_PATH })
  }
  crumbs.push({ name: title, path })
  return crumbs
}

export const componentBreadcrumbs = (lang: Lang, path: string, title: string): BreadcrumbCrumb[] => {
  const crumbs: BreadcrumbCrumb[] = [homeCrumb()]
  if (path !== COMPONENTS_INDEX_PATH) {
    crumbs.push({ name: getDictionary(lang).header.components, path: COMPONENTS_INDEX_PATH })
  }
  crumbs.push({ name: title, path })
  return crumbs
}

export const homeJsonLd = (lang: Lang) => {
  const { titles } = getDictionary(lang)
  const url = absoluteUrl(lang, "/")
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: "Werewolf",
        url: SITE_URL,
        logo: `${SITE_URL}/icon.svg`,
        sameAs: ["https://github.com/joeynguyen1412/werewolf-ui"],
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: "Werewolf",
        url,
        inLanguage: lang === "vi" ? "vi-VN" : "en-US",
        description: titles.homeDescription,
        publisher: { "@id": ORGANIZATION_ID },
      },
      {
        "@type": "SoftwareApplication",
        "@id": SOFTWARE_ID,
        name: "Werewolf UI",
        description: titles.homeDescription,
        url,
        applicationCategory: "DeveloperApplication",
        isAccessibleForFree: true,
        license: "https://opensource.org/licenses/MIT",
        softwareVersion: CLI_VERSION,
        author: { "@id": ORGANIZATION_ID },
        publisher: { "@id": ORGANIZATION_ID },
      },
    ],
  }
}

const plainText = (text: string): string =>
  text
    .replace(/\[([^\]]+)\](\([^)]+\))/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")

const proseOrCommand = (block: Block): string => {
  if (block.type === "p") return plainText(block.text)
  if (block.type === "code") return block.code
  return ""
}

const blocksAnswer = (blocks: Block[]): string =>
  blocks
    .map((block, i) => {
      // A paragraph right before a list is the list intro or empty state, so it is omitted
      // because otherwise a dynamic catalog line can contradict the answer.
      if (block.type === "p" && blocks[i + 1]?.type === "list") return ""
      return proseOrCommand(block)
    })
    .filter(Boolean)
    .join(" ")

const sectionAnswer = (section: DocSection): string =>
  [blocksAnswer(section.blocks), ...(section.sections ?? []).map(sectionAnswer)].filter(Boolean).join(" ")

export const faqQuestions = (sections: DocSection[]): { name: string; text: string }[] =>
  sections.flatMap((section) => {
    const nested = section.sections ?? []
    if (nested.length) return faqQuestions(nested)
    return [{ name: plainText(section.title), text: sectionAnswer(section) }]
  })

export const faqPageJsonLd = (lang: Lang) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqQuestions(loadDoc("troubleshooting", lang).sections).map((question) => ({
    "@type": "Question",
    name: question.name,
    acceptedAnswer: { "@type": "Answer", text: question.text },
  })),
})
