"use client"

import * as React from "react"
import {
  IconBorderCornerIos,
  IconBorderCornerPill,
  IconBorderCornerRounded,
  IconBorderCornerSquare,
  IconPalette,
} from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { ColorPicker } from "@/registry/werewolf/ui/color-picker"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/ui/popover"
import { Separator } from "@/registry/werewolf/ui/separator"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import type { Dictionary } from "@/lib/dictionaries"
import { PREFS_KEY, followSystemTheme, previewCss, readPrefs, savePrefs, setDragging } from "@/lib/site-prefs"
import {
  DEFAULT_SEED,
  RADIUS_LEVELS,
  TINT_STEPS,
  hasHue,
  isDefaultSeed,
  prefsFromSeed,
  seedFromPrefs,
  themeCommand,
  type RadiusLevel,
  type Seed,
} from "@/lib/theme-defaults"
import { ThemeSwitch } from "./theme-switch"

type ThemeModule = typeof import("@/lib/theme")
// The color math is large and only the panel needs it, so it loads on first use.
let themeModule: Promise<ThemeModule> | undefined
const loadTheme = () => (themeModule ??= import("@/lib/theme"))

const currentMode = (): "dark" | "light" =>
  document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark"

type Used = { picked: string; used: string; notice: "adjusted" | "flipped" | null }

// Square to round, one Tabler corner per level. These icons have no filled variant; the toggle's own on state marks
// the selected one.
const RADIUS_ICONS: Record<RadiusLevel, typeof IconBorderCornerSquare> = {
  sharp: IconBorderCornerSquare,
  default: IconBorderCornerRounded,
  round: IconBorderCornerIos,
  pill: IconBorderCornerPill,
}

const rowLabel = "text-sm font-medium text-text-primary"

/**
 * Mode, accent, gray tint and radius for the whole site. Themes come from the token build's own code, so every
 * choice gets the same contrast checks, and the copied command and file give a project exactly this theme.
 */
export function ThemePanel({ dict }: { dict: Pick<Dictionary, "theme" | "accent" | "header"> }) {
  const t = dict.theme
  const [seed, setSeed] = React.useState<Seed>(DEFAULT_SEED)
  const [used, setUsed] = React.useState<Used | null>(null)
  const [copied, setCopied] = React.useState<"command" | "css" | null>(null)
  const [accentOpen, setAccentOpen] = React.useState(false)
  const frame = React.useRef(0)
  const flashTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const latest = React.useRef<Seed>(DEFAULT_SEED)
  const saved = React.useRef<Seed>(DEFAULT_SEED)
  const tintId = React.useId()
  const tintHelpId = React.useId()
  const radiusId = React.useId()

  const evaluate = React.useCallback(async (next: Seed) => {
    const theme = await loadTheme()
    const built = theme.themeFor(next)
    const mode = currentMode()
    const usedHex = theme.usedAccent(built, mode)
    setUsed({ picked: next.accent, used: usedHex, notice: theme.accentNotice(next.accent, usedHex, mode) })
    return isDefaultSeed(next) ? "" : theme.overrideCss(built)
  }, [])

  // Follows the OS while the mode is System, also while the panel (and its mode switch) is closed.
  React.useEffect(() => followSystemTheme(), [])

  // A pending "Copied" reset must not fire after the panel is gone.
  React.useEffect(() => () => clearTimeout(flashTimer.current), [])

  React.useEffect(() => {
    const stored = readPrefs(localStorage.getItem(PREFS_KEY))
    const next = seedFromPrefs(stored)
    setSeed(next)
    latest.current = next
    saved.current = next
    // The stored CSS comes from the build the choices were made on; rebuild it from this build's tokens. The default
    // seed overrides nothing, so CSS, densities or malformed choices an older build left behind are cleared.
    if (!isDefaultSeed(next)) {
      evaluate(next)
        .then((css) => savePrefs({ ...prefsFromSeed(next), css }))
        .catch(() => {})
    } else if (stored.css || stored.accent || stored.tint != null || stored.radius || "density" in stored) {
      savePrefs({ ...prefsFromSeed(DEFAULT_SEED), css: "" })
    }
  }, [evaluate])

  const commit = async (next: Seed) => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    setSeed(next)
    latest.current = next
    try {
      const css = await evaluate(next)
      savePrefs({ ...prefsFromSeed(next), css })
      saved.current = next
    } catch {
      // The generator refused this seed: keep the last good theme on the page and in the controls.
      setSeed(saved.current)
      latest.current = saved.current
      // A drag may have left its preview CSS on the page: show the saved theme again.
      previewCss(readPrefs(localStorage.getItem(PREFS_KEY)).css ?? "")
    } finally {
      setDragging(false)
    }
  }

  // Live: at most one theme update per animation frame while the accent is dragged.
  const previewAccent = (accent: string) => {
    const next = { ...latest.current, accent }
    setSeed(next)
    latest.current = next
    setDragging(true)
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      evaluate(latest.current)
        .then(previewCss)
        .catch(() => {})
    })
  }

  // A single-select group clears its value when the selected item is pressed again; one step always stays selected.
  const pickTint = (value: string) => value && void commit({ ...latest.current, "gray-tint": Number(value) })
  const pickRadius = (value: string) => value && void commit({ ...latest.current, "radius-base": value })

  const flash = (what: "command" | "css") => {
    setCopied(what)
    clearTimeout(flashTimer.current)
    flashTimer.current = setTimeout(() => setCopied(null), 2000)
  }
  const exportFile = async () => (await loadTheme()).exportCss(latest.current)
  const copyCommand = async () => {
    try {
      await navigator.clipboard.writeText(themeCommand(latest.current))
      flash("command")
    } catch {
      // Clipboard refused: the label stays as it is.
    }
  }
  const copyCss = async () => {
    try {
      await navigator.clipboard.writeText(await exportFile())
      flash("css")
    } catch {
      // Clipboard refused: the label stays as it is.
    }
  }
  const download = async () => {
    try {
      const url = URL.createObjectURL(new Blob([await exportFile()], { type: "text/css" }))
      const link = Object.assign(document.createElement("a"), { href: url, download: "werewolf.css" })
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      // The file could not be built: there is nothing to download.
    }
  }

  const tintOn = hasHue(seed.accent)
  const tintLabels = [t.tintNone, t.tintSubtle, t.tintStrong]
  const tintValue = (TINT_STEPS as readonly number[]).includes(seed["gray-tint"]) ? String(seed["gray-tint"]) : ""
  const radiusLabels: Record<RadiusLevel, string> = {
    sharp: t.radiusSharp,
    default: t.radiusDefault,
    round: t.radiusRound,
    pill: t.radiusPill,
  }

  return (
    <Popover
      onOpenChange={(open) => {
        if (open) void evaluate(latest.current).catch(() => {})
        // The accent picker closes with the panel; it must not open again on its own with the next panel.
        else setAccentOpen(false)
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="secondary" size="sm" aria-label={t.trigger}>
          <IconPalette size={16} aria-hidden />
          <span className="hidden sm:inline">{t.trigger}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label={t.trigger}
        data-slot="theme-panel"
        // Never taller than the screen below the header, minus spacing-sm: on a short screen the panel scrolls, so
        // Reset stays in reach.
        className="flex max-h-[calc(100dvh-var(--site-header-height,8rem)-var(--spacing-sm))] w-80 flex-col gap-md overflow-y-auto"
        // Below md the accent picker is a Sheet on a layer stack this panel does not share, and this panel hears
        // Escape first, so one Escape would close both. Keep the panel open and close only the picker. Closing it from
        // here skips the picker's commit-on-close, so a color still mid-drag is dropped; a release or Enter has
        // already committed it. On desktop the picker's popover shares this panel's stack and closes itself first.
        onEscapeKeyDown={(event) => {
          if (!accentOpen) return
          event.preventDefault()
          setAccentOpen(false)
        }}
      >
        <div className="flex flex-col gap-xs">
          <span className={rowLabel}>{t.mode}</span>
          <ThemeSwitch dict={dict.header} onChange={() => void evaluate(latest.current).catch(() => {})} />
        </div>

        <div className="flex flex-col gap-xs">
          <span className={rowLabel}>{t.accent}</span>
          <ColorPicker
            aria-label={dict.accent.trigger}
            title={dict.accent.title}
            variant="input"
            size="sm"
            align="end"
            className="w-full"
            value={seed.accent}
            open={accentOpen}
            onOpenChange={setAccentOpen}
            onValueChange={previewAccent}
            onValueCommit={(hex) => void commit({ ...latest.current, accent: hex })}
            hexLabel={dict.accent.hex}
            hexPlaceholder={dict.accent.placeholder}
            hexError={dict.accent.invalid}
            areaLabel={dict.accent.areaLabel}
            hueLabel={dict.accent.hueLabel}
            saturationLabel={dict.accent.saturationLabel}
            brightnessLabel={dict.accent.brightnessLabel}
          >
            <p className="text-sm text-text-secondary">{dict.accent.help}</p>
          </ColorPicker>
          {used?.notice && (
            <div className="flex flex-col gap-xs" data-slot="accent-used">
              <div className="flex items-center gap-md text-sm text-text-secondary">
                <AccentSample label={dict.accent.picked} color={used.picked} />
                <AccentSample label={dict.accent.used} color={used.used} />
              </div>
              <p className="text-sm text-text-secondary">
                {used.notice === "flipped" ? dict.accent.flipped : dict.accent.adjusted}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-xs" data-slot="theme-tint">
          <span id={tintId} className={rowLabel}>
            {t.tint}
          </span>
          <ToggleGroup
            type="single"
            size="sm"
            aria-labelledby={tintId}
            aria-describedby={tintOn ? undefined : tintHelpId}
            disabled={!tintOn}
            value={tintValue}
            onValueChange={pickTint}
          >
            {TINT_STEPS.map((step, i) => (
              <ToggleGroupItem key={step} value={String(step)}>
                {tintLabels[i]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {!tintOn && (
            <p id={tintHelpId} className="text-sm text-text-secondary">
              {t.tintNoHue}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-xs" data-slot="theme-radius">
          <span id={radiusId} className={rowLabel}>
            {t.radius}
          </span>
          <div className="flex items-center gap-sm">
            <ToggleGroup
              type="single"
              size="sm"
              aria-labelledby={radiusId}
              value={seed["radius-base"]}
              onValueChange={pickRadius}
            >
              {RADIUS_LEVELS.map((level) => {
                const Icon = RADIUS_ICONS[level]
                return (
                  <ToggleGroupItem key={level} value={level} iconOnly aria-label={radiusLabels[level]} title={radiusLabels[level]}>
                    <Icon size={16} aria-hidden />
                  </ToggleGroupItem>
                )
              })}
            </ToggleGroup>
            <span aria-hidden className="text-sm text-text-secondary">
              {radiusLabels[seed["radius-base"] as RadiusLevel]}
            </span>
          </div>
        </div>

        <Separator />

        <div className="flex flex-col gap-xs">
          <div className="flex flex-wrap gap-sm">
            <Button variant="solid" size="sm" onClick={copyCommand}>
              {copied === "command" ? t.copied : t.copyCommand}
            </Button>
            <Button variant="secondary" size="sm" onClick={copyCss}>
              {copied === "css" ? t.copied : t.copyCss}
            </Button>
            <Button variant="secondary" size="sm" onClick={download}>
              {t.downloadCss}
            </Button>
          </div>
          <p className="text-sm text-text-secondary">{t.exportHelp}</p>
        </div>

        <div className="flex items-center justify-between gap-md text-sm text-text-secondary">
          <Button variant="ghost" size="sm" onClick={() => void commit(DEFAULT_SEED)}>
            {t.reset}
          </Button>
          <span>{t.saved}</span>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function AccentSample({ label, color }: { label: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-xs">
      <span aria-hidden className="size-4 rounded-inner border border-border-strong" style={{ backgroundColor: color }} />
      <span>
        {label} <span className="font-mono text-text-primary">{color}</span>
      </span>
    </span>
  )
}
