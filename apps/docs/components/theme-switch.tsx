"use client"

import * as React from "react"
import { IconDeviceDesktop, IconMoon, IconMoonFilled, IconSun, IconSunFilled } from "@tabler/icons-react"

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

  // Tabler has no fill weight: the on state uses the *Filled variant of the same icon (DESIGN.md 9.1).
  const options: { value: ThemePref; label: string; Icon: typeof IconSun; IconOn: typeof IconSunFilled }[] = [
    { value: "system", label: dict.system, Icon: IconDeviceDesktop, IconOn: IconDeviceDesktop },
    { value: "light", label: dict.light, Icon: IconSun, IconOn: IconSunFilled },
    { value: "dark", label: dict.dark, Icon: IconMoon, IconOn: IconMoonFilled },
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
        {options.map(({ value, label, Icon, IconOn }) => (
          <TabsTrigger key={value} value={value} iconOnly aria-label={label} title={label} aria-controls={undefined}>
            {theme === value ? <IconOn size={16} aria-hidden /> : <Icon size={16} aria-hidden />}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
