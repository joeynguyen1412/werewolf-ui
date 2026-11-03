"use client"

import type { Dictionary } from "@/lib/dictionaries"
import { toastCopied, toastCopyFailed, toastDownload, toastTheme } from "@/lib/action-toasts"
import { ThemePanel as KitThemePanel, type ThemePanelNotify } from "@/site-kit/theme-panel"
import { ThemeSwitch } from "./theme-switch"

const notify: ThemePanelNotify = { theme: toastTheme, copied: toastCopied, copyFailed: toastCopyFailed, download: toastDownload }

/** The docs' theme panel: the site kit's panel (site-kit/theme-panel.tsx) with the docs' words, toasts and mode switch. */
export function ThemePanel({
  dict,
  ...props
}: {
  dict: Pick<Dictionary, "theme" | "accent" | "header" | "site">
  /** none renders no trigger: the panel opens from open, such as from the mobile menu. */
  trigger?: "button" | "icon" | "text" | "none"
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  return (
    <KitThemePanel
      labels={{ theme: dict.theme, accent: dict.accent, close: dict.site.close }}
      notify={notify}
      modeSwitch={(onChange) => <ThemeSwitch dict={dict.header} onChange={onChange} />}
      {...props}
    />
  )
}
