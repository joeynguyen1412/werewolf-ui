import type { SearchPaletteGroup } from "@/components/search-palette"
import type { Dictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { navFor } from "@/lib/nav"
import type { ZoneMenu } from "@/lib/zone-menu"

/**
 * Docs pages, components and, when the Pro zone is connected, its apps, blocks and effects: one list for the whole
 * site. The zone is a separate app, so its entries open with a full page load. The Pro list stays in the zone; this
 * only reads its titles and links.
 */
export function searchGroups(lang: Lang, dict: Dictionary, proMenu: ZoneMenu | null = null): SearchPaletteGroup[] {
  const site = [...navFor(lang, dict), ...navFor(lang, dict, "components")].map((group) => ({
    label: group.label,
    items: group.items.map((item) => ({ title: item.title, href: item.href })),
  }))
  if (!proMenu) return site
  const pro = proMenu.kinds.map((kind) => ({
    label: `${dict.header.pro}: ${kind.label}`,
    items: [
      { title: kind.all.title, href: kind.all.href, external: true },
      ...kind.groups.flatMap((group) =>
        group.items.map((item) => ({ title: item.title, href: item.href, keywords: [group.label, ...(item.keywords ?? [])], external: true })),
      ),
    ],
  }))
  return [...site, ...pro]
}
