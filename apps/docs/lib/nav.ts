import registry from "../../../registry.json"
import type { Dictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"

export type NavItem = { title: string; href: string }
export type NavGroup = { label: string; items: NavItem[]; group?: ComponentGroup }

type RegistryItem = {
  name: string
  type: string
  title?: string
  description?: string
  categories?: string[]
}

// Components come from registry.json (every registry:ui item), never a hand-written list.
export const components = (registry.items as RegistryItem[])
  .filter((item) => item.type === "registry:ui")
  .map((item) => ({
    name: item.name,
    title: item.title ?? item.name,
    description: item.description ?? "",
    group: item.categories?.[0] ?? "",
  }))

/** Component groups in the order the docs show them. Every registry:ui item has exactly one (a test checks). */
export const COMPONENT_GROUPS = [
  "Actions",
  "Forms",
  "Overlays",
  "Navigation",
  "Layout",
  "Data display",
  "Feedback",
  "Chat",
] as const
export type ComponentGroup = (typeof COMPONENT_GROUPS)[number]

/** Components of one group, A to Z by title. */
export const componentsIn = (group: string) =>
  components.filter((c) => c.group === group).sort((a, b) => a.title.localeCompare(b.title, "en"))

export const firstSentence = (text: string) => text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text

/** A card's summary: the description up to its first sentence end or its first ": ", where a list of parts or props begins. */
export function cardSummary(text: string): string {
  const sentence = firstSentence(text)
  const colon = text.indexOf(": ")
  return colon >= 0 && colon < sentence.length ? `${text.slice(0, colon)}.` : sentence
}

export const docsPath = (page: string) => `/docs/${page}`
export const componentPath = (name: string) => `/components/${name}`
export const componentHref = (name: string, lang: Lang = "en") => localePath(lang, componentPath(name))

/** Guides and components have separate sidebars. */
export function navFor(lang: Lang, dict: Dictionary, area: "docs" | "components" = "docs"): NavGroup[] {
  const item = (title: string, path: string): NavItem => ({
    title,
    href: localePath(lang, path),
  })
  if (area === "components") return COMPONENT_GROUPS.map((group) => ({
    group,
    label: dict.groups[group],
    items: componentsIn(group).map((c) => item(c.title, componentPath(c.name))),
  }))
  return [
    {
      label: dict.nav.getStarted,
      items: [
        item(dict.nav.introduction, docsPath("introduction")),
        item(dict.nav.installation, docsPath("installation")),
        item(dict.nav.migration, docsPath("migration")),
        item(dict.nav.designSkill, docsPath("design-skill")),
      ],
    },
    {
      label: dict.nav.guides,
      items: [
        item(dict.nav.usage, docsPath("usage")),
        item(dict.nav.screenPatterns, docsPath("screen-patterns")),
        item(dict.nav.theming, docsPath("theming")),
        item(dict.nav.agents, docsPath("agents")),
        item(dict.nav.accessibility, docsPath("accessibility")),
        item(dict.nav.interactionTesting, docsPath("interaction-testing")),
      ],
    },
    {
      label: dict.nav.foundations,
      items: [
        item(dict.nav.colors, docsPath("foundations/colors")),
        item(dict.nav.typography, docsPath("typography")),
        item(dict.nav.iconography, docsPath("iconography")),
        item(dict.nav.motion, docsPath("motion")),
        item(dict.nav.tokens, docsPath("tokens")),
      ],
    },
    {
      label: dict.nav.reference,
      items: [
        item(dict.nav.cli, docsPath("cli")),
        item(dict.nav.troubleshooting, docsPath("troubleshooting")),
        item(dict.nav.changelog, docsPath("changelog")),
        item(dict.nav.references, docsPath("references")),
      ],
    },
  ]
}

// Exact match, so /docs/tokens is not active on a nested path.
export const isActive = (href: string, pathname: string) => pathname === href
