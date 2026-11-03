"use client"

import { Toaster } from "@/registry/werewolf/ui/toast"
import { toastText } from "@/lib/action-toasts"
import type { Lang } from "@/lib/i18n"

/**
 * The site's one Toaster, for the toasts after an action (lib/action-toasts.tsx). Mounted first in the body, so it is the
 * Toaster that shows toast() toasts; the Toasters inside component previews show only their own examples.
 */
export function SiteToaster({ lang }: { lang: Lang }) {
  return (
    <div data-slot="site-toaster" className="contents">
      <Toaster labels={{ region: toastText("region", lang), dismiss: toastText("dismiss", lang) }} />
    </div>
  )
}
