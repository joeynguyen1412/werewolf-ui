"use client"

import { cn } from "@/registry/werewolf/lib/utils"
import type { Dictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { LanguageSwitch } from "./language-switch"
import { ThemePanel } from "./theme-panel"
import { ThemeSwitch } from "./theme-switch"

export function PrefsRow({
  lang,
  dict,
  className,
}: {
  lang: Lang
  dict: Pick<Dictionary, "theme" | "accent" | "header" | "site">
  className?: string
}) {
  return (
    <div data-slot="prefs-row" className={cn("flex flex-wrap items-center gap-sm", className)}>
      <ThemeSwitch dict={dict.header} />
      <ThemePanel dict={dict} trigger="icon" />
      <LanguageSwitch lang={lang} dict={dict.header} />
    </div>
  )
}
