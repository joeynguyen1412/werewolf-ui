"use client"

import * as React from "react"

import { Button } from "@/registry/werewolf/ui/button"
import { ColorPicker } from "@/registry/werewolf/ui/color-picker"
import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import type { Dictionary } from "@/lib/dictionaries"
import { PREFS_KEY, previewCss, readPrefs, savePrefs, setDragging } from "@/lib/site-prefs"
import { DEFAULT_ACCENT, DEFAULT_DENSITY, DENSITIES } from "@/lib/theme-defaults"

type ThemeModule = typeof import("@/lib/theme")
// The color math is large and only the picker needs it, so it loads on first use.
let themeModule: Promise<ThemeModule> | undefined
const loadTheme = () => (themeModule ??= import("@/lib/theme"))

const currentMode = (): "dark" | "light" =>
  document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark"

type Used = {
  picked: string
  used: string
  notice: "adjusted" | "flipped" | null
}

// Same hex means no override at all, so the stored CSS stays empty for the default theme.
const isDefault = (accent: string, density: string) => accent === DEFAULT_ACCENT && density === DEFAULT_DENSITY

/**
 * Picks the accent (and density) for the whole site. The theme comes from the token build's own code, so a picked
 * color gets the same contrast checks, and the exported file is the one the install gives.
 */
export function AccentPicker({ dict }: { dict: Dictionary["accent"] }) {
  const [accent, setAccent] = React.useState(DEFAULT_ACCENT)
  const [density, setDensity] = React.useState<string>(DEFAULT_DENSITY)
  const [used, setUsed] = React.useState<Used | null>(null)
  const [copied, setCopied] = React.useState(false)
  const frame = React.useRef(0)
  const latest = React.useRef({ accent, density })

  const evaluate = React.useCallback(async (nextAccent: string, nextDensity: string) => {
    const theme = await loadTheme()
    const built = theme.themeFor(nextAccent, nextDensity)
    const mode = currentMode()
    const usedHex = theme.usedAccent(built, mode)
    setUsed({
      picked: nextAccent,
      used: usedHex,
      notice: theme.accentNotice(nextAccent, usedHex, mode),
    })
    return {
      built,
      css: isDefault(nextAccent, nextDensity) ? "" : theme.overrideCss(built),
    }
  }, [])

  React.useEffect(() => {
    const stored = readPrefs(localStorage.getItem(PREFS_KEY))
    const nextAccent = /^#[0-9a-f]{6}$/i.test(stored.accent ?? "") ? stored.accent!.toLowerCase() : DEFAULT_ACCENT
    const nextDensity = (DENSITIES as readonly string[]).includes(stored.density ?? "")
      ? stored.density!
      : DEFAULT_DENSITY
    setAccent(nextAccent)
    setDensity(nextDensity)
    latest.current = { accent: nextAccent, density: nextDensity }
    // The stored CSS comes from the build the choice was made on; rebuild it from this build's tokens.
    if (!isDefault(nextAccent, nextDensity)) {
      evaluate(nextAccent, nextDensity)
        .then(({ css }) => savePrefs({ accent: nextAccent, density: nextDensity, css }))
        .catch(() => {})
    }
  }, [evaluate])

  // Live: at most one theme update per animation frame while dragging.
  const preview = (hex: string) => {
    setAccent(hex)
    latest.current = { ...latest.current, accent: hex }
    setDragging(true)
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      const { accent: a, density: d } = latest.current
      evaluate(a, d)
        .then(({ css }) => previewCss(css))
        .catch(() => {})
    })
  }

  const commit = async (nextAccent: string, nextDensity: string) => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    latest.current = { accent: nextAccent, density: nextDensity }
    try {
      const { css } = await evaluate(nextAccent, nextDensity)
      savePrefs({
        accent: isDefault(nextAccent, nextDensity) ? "" : nextAccent,
        density: nextDensity === DEFAULT_DENSITY ? "" : nextDensity,
        css,
      })
    } finally {
      setDragging(false)
    }
  }

  const reset = () => {
    setAccent(DEFAULT_ACCENT)
    setDensity(DEFAULT_DENSITY)
    void commit(DEFAULT_ACCENT, DEFAULT_DENSITY)
  }

  const exportFile = async () => (await loadTheme()).exportCss(accent, density)

  const copy = async () => {
    await navigator.clipboard.writeText(await exportFile())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const download = async () => {
    const url = URL.createObjectURL(new Blob([await exportFile()], { type: "text/css" }))
    const link = Object.assign(document.createElement("a"), {
      href: url,
      download: "werewolf.css",
    })
    link.click()
    URL.revokeObjectURL(url)
  }

  const densityLabel: Record<string, string> = {
    compact: dict.compact,
    default: dict.default,
    comfortable: dict.comfortable,
  }
  const changed = used && used.notice

  return (
    <div className="flex min-w-0 flex-col gap-xs sm:w-44">
      <span className="text-xs font-medium text-text-secondary">{dict.trigger}</span>
      <ColorPicker
        aria-label={dict.trigger}
        title={dict.title}
        variant="input"
        className="w-full"
        size="sm"
        align="end"
        value={accent}
        onValueChange={preview}
        onValueCommit={(hex) => void commit(hex, latest.current.density)}
        onOpenChange={(open) => open && void evaluate(accent, density).catch(() => {})}
        hexLabel={dict.hex}
        hexPlaceholder={dict.placeholder}
        hexError={dict.invalid}
        areaLabel={dict.areaLabel}
        hueLabel={dict.hueLabel}
        saturationLabel={dict.saturationLabel}
        brightnessLabel={dict.brightnessLabel}
      >
        <div className="flex flex-col gap-sm">
          {changed && (
            <div className="flex flex-col gap-xs" data-slot="accent-used">
              <div className="flex items-center gap-md text-sm text-text-secondary">
                <AccentSample label={dict.picked} color={used.picked} />
                <AccentSample label={dict.used} color={used.used} />
              </div>
              <p className="text-sm text-text-secondary">{used.notice === "flipped" ? dict.flipped : dict.adjusted}</p>
            </div>
          )}
          <p className="text-sm text-text-secondary">{dict.help}</p>
          <div className="flex flex-col gap-xs">
            <span id="accent-density-label" className="text-sm font-medium text-text-primary">
              {dict.density}
            </span>
            <Tabs
              value={density}
              onValueChange={(value) => {
                setDensity(value)
                void commit(latest.current.accent, value)
              }}
            >
              <TabsList variant="segmented" size="sm" fullWidth aria-labelledby="accent-density-label">
                {DENSITIES.map((value) => (
                  <TabsTrigger key={value} value={value} aria-controls={undefined}>
                    {densityLabel[value]}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
          <div className="flex items-center justify-between gap-md text-sm text-text-secondary">
            <Button variant="ghost" size="sm" onClick={reset}>
              {dict.reset}
            </Button>
            <span>{dict.saved}</span>
          </div>
          <div className="flex flex-col gap-xs">
            <div className="flex gap-sm">
              <Button variant="secondary" size="sm" onClick={copy}>
                {copied ? dict.copied : dict.copyCss}
              </Button>
              <Button variant="secondary" size="sm" onClick={download}>
                {dict.downloadCss}
              </Button>
            </div>
            <p className="text-sm text-text-secondary">{dict.exportHelp}</p>
          </div>
        </div>
      </ColorPicker>
    </div>
  )
}

function AccentSample({ label, color }: { label: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-xs">
      <span
        aria-hidden
        className="size-4 rounded-inner border border-border-strong"
        style={{ backgroundColor: color }}
      />
      <span>
        {label} <span className="font-mono text-text-primary">{color}</span>
      </span>
    </span>
  )
}
