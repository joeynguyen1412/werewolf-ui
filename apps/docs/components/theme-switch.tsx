"use client"

import * as React from "react"
import { DesktopIcon, MoonIcon, SunIcon } from "@phosphor-icons/react"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/ui/select"
import type { Dictionary } from "@/lib/dictionaries"
import { PREFS_KEY, readPrefs, resolveTheme, savePrefs, type ThemePref } from "@/lib/site-prefs"

const LIGHT_QUERY = "(prefers-color-scheme: light)"

/** A labelled mode picker shows the current preference in text. */
export function ThemeSwitch({ dict }: { dict: Dictionary["header"] }) {
  const labelId = React.useId()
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
  const selected = options.find((option) => option.value === theme)!
  return (
    <div className="flex min-w-0 flex-col gap-xs sm:w-40">
      <span id={labelId} className="text-xs font-medium text-text-secondary">{dict.theme}</span>
      <Select value={theme} onValueChange={(value) => {
        setTheme(value as ThemePref)
        savePrefs({ theme: value as ThemePref })
      }}>
        <SelectTrigger size="sm" aria-labelledby={labelId}>
          <SelectValue>
            <span className="flex items-center gap-sm">
              <selected.Icon size={16} weight="regular" aria-hidden />
              {selected.label}
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent position="popper" align="end">
          {options.map(({ value, label, Icon }) => (
            <SelectItem key={value} value={value}>
              <span className="flex items-center gap-sm">
                <Icon size={16} weight="regular" aria-hidden />{label}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
