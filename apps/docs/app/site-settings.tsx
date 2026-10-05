"use client"

import * as React from "react"
import { DesktopIcon, MoonIcon, SunIcon } from "@phosphor-icons/react"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  applyPrefs,
  PREFS_KEY,
  readPrefs,
  resolveTheme,
  VARIANTS_URL,
  type SitePrefs,
  type ThemePref,
  type ThemeVariants,
} from "@/lib/site-prefs"

const THEMES: { value: ThemePref; label: string; Icon: typeof SunIcon }[] = [
  { value: "system", label: "System", Icon: DesktopIcon },
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
]

const LIGHT_QUERY = "(prefers-color-scheme: light)"

const fieldClassName = cn(
  "h-element-sm rounded-element border border-border-control bg-background-sunken px-sm text-sm text-text-primary",
  "outline-hidden transition-[color,background-color,border-color] duration-fast ease-standard focus-visible:focus-ring"
)

/** Light/dark, accent and density for the whole docs site. Components read the page tokens directly. */
export function SiteSettings() {
  const [variants, setVariants] = React.useState<ThemeVariants | null>(null)
  const [prefs, setPrefs] = React.useState<Omit<SitePrefs, "css">>({ theme: "system", accent: "", density: "" })

  React.useEffect(() => {
    const stored = readPrefs(localStorage.getItem(PREFS_KEY))
    setPrefs({ theme: stored.theme ?? "system", accent: stored.accent ?? "", density: stored.density ?? "" })
    fetch(VARIANTS_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((v: ThemeVariants | null) => v && setVariants(v))
      .catch(() => {})
  }, [])

  // Follow the OS while the choice is "system".
  React.useEffect(() => {
    if (prefs.theme !== "system") return
    const mq = window.matchMedia(LIGHT_QUERY)
    const sync = () => document.documentElement.setAttribute("data-theme", resolveTheme("system", mq.matches))
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [prefs.theme])

  const accent = prefs.accent || variants?.defaults.accent || ""
  const density = prefs.density || variants?.defaults.density || ""

  function update(next: Partial<Omit<SitePrefs, "css">>) {
    const merged = { ...prefs, accent, density, ...next }
    setPrefs(merged)
    const css = variants
      ? (variants.accents[merged.accent]?.css ?? "") + (variants.densities[merged.density]?.css ?? "")
      : ""
    applyPrefs({ ...merged, css }, window.matchMedia(LIGHT_QUERY).matches)
  }

  return (
    <div className="flex flex-wrap items-center gap-md">
      <div role="radiogroup" aria-label="Theme" className="inline-flex gap-xs rounded-element border border-border bg-background-sunken p-xs">
        {THEMES.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={prefs.theme === value}
            aria-label={label}
            title={label}
            onClick={() => update({ theme: value })}
            className={cn(
              "inline-flex size-element-sm items-center justify-center rounded-inner text-icon-secondary",
              "outline-hidden transition-[color,background-color] duration-fast ease-standard hover:text-icon-primary focus-visible:focus-ring",
              "aria-checked:bg-background-raised aria-checked:text-icon-primary aria-checked:shadow-low"
            )}
          >
            <Icon size={16} weight={prefs.theme === value ? "fill" : "regular"} aria-hidden />
          </button>
        ))}
      </div>

      <label className="flex items-center gap-sm text-sm text-text-secondary">
        Accent
        <select
          className={fieldClassName}
          value={accent}
          disabled={!variants}
          onChange={(e) => update({ accent: e.target.value })}
        >
          {variants &&
            Object.entries(variants.accents).map(([name, { hex }]) => (
              <option key={name} value={name}>
                {name} {hex}
              </option>
            ))}
        </select>
      </label>

      <label className="flex items-center gap-sm text-sm text-text-secondary">
        Density
        <select
          className={fieldClassName}
          value={density}
          disabled={!variants}
          onChange={(e) => update({ density: e.target.value })}
        >
          {variants && Object.keys(variants.densities).map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
    </div>
  )
}
