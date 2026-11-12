import type { NavGroup } from "@/lib/nav"
import { componentPath } from "@/lib/nav"
import { localePath, type Lang } from "@/lib/i18n"
import { hasNative } from "@/lib/native-page"
import { SPECS } from "@/lib/specs"

/** Marks the sidebar entries of components that ship native code. Kept out of nav.ts so the client bundle never loads the specs. */
export function withNativeLabels(nav: NavGroup[], lang: Lang, label: string): NavGroup[] {
  const native = new Set(
    Object.values(SPECS)
      .filter(hasNative)
      .map((spec) => localePath(lang, componentPath(spec.name))),
  )
  return nav.map((group) => ({
    ...group,
    items: group.items.map((item) => (native.has(item.href) ? { ...item, trailing: label } : item)),
  }))
}
