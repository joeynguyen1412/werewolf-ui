"use client"

import * as React from "react"
import { DesktopIcon, MoonIcon, SunIcon } from "@phosphor-icons/react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/ui/select"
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

const variantCss = (variants: ThemeVariants, accent: string, density: string) =>
  (variants.accents[accent]?.css ?? "") + (variants.densities[density]?.css ?? "")

/** Light/dark, accent and density for the whole docs site. Components read the page tokens directly. */
export function SiteSettings() {
  const [variants, setVariants] = React.useState<ThemeVariants | null>(null)
  const [prefs, setPrefs] = React.useState<Omit<SitePrefs, "css">>({ theme: "system", accent: "", density: "" })

  React.useEffect(() => {
    const raw = localStorage.getItem(PREFS_KEY)
    const stored = readPrefs(raw)
    const initial = { theme: stored.theme ?? "system", accent: stored.accent ?? "", density: stored.density ?? "" }
    setPrefs(initial)
    fetch(VARIANTS_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((v: ThemeVariants | null) => {
        if (!v) return
        setVariants(v)
        // The stored CSS comes from the build the choice was made on; rebuild it from this build's variants.
        if (!raw) return
        const css = variantCss(v, initial.accent || v.defaults.accent, initial.density || v.defaults.density)
        applyPrefs({ ...initial, css }, window.matchMedia(LIGHT_QUERY).matches)
      })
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
    const css = variants ? variantCss(variants, merged.accent, merged.density) : ""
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

      <div className="flex items-center gap-sm text-sm text-text-secondary">
        <label htmlFor="site-accent">Accent</label>
        <Select value={accent} onValueChange={(value) => update({ accent: value })} disabled={!variants}>
          <SelectTrigger id="site-accent" size="sm" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {variants &&
              Object.entries(variants.accents).map(([name, { hex }]) => (
                <SelectItem key={name} value={name}>
                  {name} {hex}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-sm text-sm text-text-secondary">
        <label htmlFor="site-density">Density</label>
        <Select value={density} onValueChange={(value) => update({ density: value })} disabled={!variants}>
          <SelectTrigger id="site-density" size="sm" className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {variants &&
              Object.keys(variants.densities).map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
