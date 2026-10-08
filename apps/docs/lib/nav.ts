import registry from "../../../registry.json"
import type { Dictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"

export type NavItem = { title: string; href: string }
export type NavGroup = { label: string; items: NavItem[] }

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
] as const
export type ComponentGroup = (typeof COMPONENT_GROUPS)[number]

/** Components of one group, A to Z by title. */
export const componentsIn = (group: string) =>
  components.filter((c) => c.group === group).sort((a, b) => a.title.localeCompare(b.title, "en"))

export const firstSentence = (text: string) => text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text

export const docsPath = (page: string) => `/docs/${page}`
export const componentPath = (name: string) => `/components/${name}`
export const componentHref = (name: string, lang: Lang = "en") => localePath(lang, componentPath(name))

/** The docs sidebar: Get started, Foundations, then one section per component group. */
export function navFor(lang: Lang, dict: Dictionary): NavGroup[] {
  const item = (title: string, path: string): NavItem => ({
    title,
    href: localePath(lang, path),
  })
  return [
    {
      label: dict.nav.getStarted,
      items: [item(dict.nav.installation, docsPath("installation")), item(dict.nav.designSkill, docsPath("design-skill"))],
    },
    {
      label: dict.nav.foundations,
      items: [
        item(dict.nav.colors, docsPath("foundations/colors")),
        item(dict.nav.typography, docsPath("typography")),
        item(dict.nav.iconography, docsPath("iconography")),
        item(dict.nav.tokens, docsPath("tokens")),
      ],
    },
    ...COMPONENT_GROUPS.map((group) => ({
      label: dict.groups[group],
      items: componentsIn(group).map((c) => item(c.title, componentPath(c.name))),
    })),
  ]
}

// Exact match, so /docs/tokens is not active on a nested path.
export const isActive = (href: string, pathname: string) => pathname === href
