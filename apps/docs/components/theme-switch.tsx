"use client"

import * as React from "react"
import { DesktopIcon, MoonIcon, SunIcon } from "@phosphor-icons/react"

import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import type { Dictionary } from "@/lib/dictionaries"
import { PREFS_KEY, readPrefs, resolveTheme, savePrefs, type ThemePref } from "@/lib/site-prefs"

const LIGHT_QUERY = "(prefers-color-scheme: light)"

/** System, Light and Dark, icon only, names in aria-label and title. */
export function ThemeSwitch({ dict }: { dict: Dictionary["header"] }) {
  const [theme, setTheme] = React.useState<ThemePref>("system")

  React.useEffect(() => {
    setTheme(readPrefs(localStorage.getItem(PREFS_KEY)).theme ?? "system")
  }, [])

  // Follow the OS while the choice is "system".
  React.useEffect(() => {
    if (theme !== "system") return
    const mq = window.matchMedia(LIGHT_QUERY)
    const sync = () => document.documentElement.setAttribute("data-theme", resolveTheme("system", mq.matches))
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [theme])

  const options: { value: ThemePref; label: string; Icon: typeof SunIcon }[] = [
    { value: "system", label: dict.system, Icon: DesktopIcon },
    { value: "light", label: dict.light, Icon: SunIcon },
    { value: "dark", label: dict.dark, Icon: MoonIcon },
  ]

  return (
    // Segmented icon-only Tabs with no panels: what changes is the whole page, so the tabs point at no panel.
    <Tabs
      value={theme}
      onValueChange={(value) => {
        setTheme(value as ThemePref)
        savePrefs({ theme: value as ThemePref })
      }}
    >
      <TabsList variant="segmented" size="sm" aria-label={dict.theme}>
        {options.map(({ value, label, Icon }) => (
          <TabsTrigger key={value} value={value} iconOnly aria-label={label} title={label} aria-controls={undefined}>
            <Icon size={16} weight={theme === value ? "fill" : "regular"} aria-hidden />
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
