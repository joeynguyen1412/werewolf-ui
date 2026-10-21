import type { SearchPaletteGroup } from "@/components/search-palette"
import type { Dictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { navFor } from "@/lib/nav"

export function searchGroups(lang: Lang, dict: Dictionary): SearchPaletteGroup[] {
  return [...navFor(lang, dict), ...navFor(lang, dict, "components")].map((group) => ({
    label: group.label,
    items: group.items.map((item) => ({ title: item.title, href: item.href })),
  }))
}
