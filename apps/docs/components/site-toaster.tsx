"use client"

import { Toaster } from "@/registry/werewolf/ui/toast"
import { toastText } from "@/lib/action-toasts"
import type { Lang } from "@/lib/i18n"

// On a page with the library's BottomNav (data-library-nav), the stack sits above the bar, level with the bottom of a
// library detail card: the bar's height, its sm margin and one sm gap, over the safe area.
const aboveLibraryNavClassName =
  "[body:has([data-library-nav])_&]:pb-[calc(var(--size-element-xl)+var(--spacing-xs)*2+var(--spacing-sm)*2+var(--spacing-safe-bottom))]"

/**
 * The site's one Toaster, for the toasts after an action (lib/action-toasts.tsx). Mounted first in the body, so it is the
 * Toaster that shows toast() toasts; the Toasters inside component previews show only their own examples.
 *
 * Its wrapper (data-slot="site-toaster", display: contents) marks it as outside any page modal: the library detail
 * card makes the rest of the page inert but leaves it out, so a toast stays clickable over the card, such as Undo
 * after a favorite saved from the card (components/library/detail-frame.tsx).
 */
export function SiteToaster({ lang }: { lang: Lang }) {
  return (
    <div data-slot="site-toaster" className="contents">
      <Toaster labels={{ region: toastText("region", lang), dismiss: toastText("dismiss", lang) }} className={aboveLibraryNavClassName} />
    </div>
  )
}
