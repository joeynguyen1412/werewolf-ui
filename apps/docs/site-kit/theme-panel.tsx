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
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/registry/werewolf/ui/sheet"
import { Separator } from "@/registry/werewolf/ui/separator"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import { PREFS_KEY, followSystemTheme, previewCss, readPrefs, savePrefs, setDragging } from "./site-prefs"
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
} from "./theme-defaults"
import { MobileSheetContent } from "./mobile-sheet"

// Part of the site kit (apps/docs/site-kit): pieces of the werewolf-ui.dev chrome that the Pro zone at /pro syncs and
// draws too, so both halves of the site share one theme panel. Kit files import only each other, react, Tabler icons
// and the registry (@/registry/werewolf/...); the site passes its own words, toasts and mode switch.

/** The words the panel shows, in the reader's language. */
export type ThemePanelLabels = {
  theme: Record<
    | "trigger" | "customize" | "mode" | "accent" | "tint" | "tintNone" | "tintSubtle" | "tintStrong" | "tintNoHue"
    | "radius" | "radiusSharp" | "radiusDefault" | "radiusRound" | "radiusPill" | "copyCommand" | "copyCss"
    | "downloadCss" | "copied" | "exportHelp" | "reset" | "saved",
    string
  >
  accent: Record<
    | "trigger" | "hex" | "placeholder" | "help" | "picked" | "used" | "adjusted" | "flipped" | "invalid" | "areaLabel"
    | "hueLabel" | "saturationLabel" | "brightnessLabel",
    string
  >
  /** The mobile sheet's close button. */
  close: string
}

/** How the site tells the reader what happened, in its own toasts. */
export type ThemePanelNotify = {
  theme: (result: "saved" | "reset" | "refused") => void
  copied: (what: "commandCopied" | "cssCopied") => void
  copyFailed: () => void
  download: (ok: boolean) => void
}

type ThemeModule = typeof import("./theme")
// The color math is large and only the panel needs it, so it loads on first use.
let themeModule: Promise<ThemeModule> | undefined
const loadTheme = () => (themeModule ??= import("./theme"))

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

// Below md the sheet slides from the bottom, like the color picker's own sheet there; from md up it slides from the
// left, the edge its trigger sits on (the sidebar footer), so it opens from the button and focus returns beside the
// closed edge. The server renders the desktop choice; a narrow screen swaps after hydration, while the sheet is closed.
const MD_WIDTH = 768
function useIsDesktop() {
  return React.useSyncExternalStore(
    (notify) => {
      window.addEventListener("resize", notify)
      return () => window.removeEventListener("resize", notify)
    },
    () => window.innerWidth >= MD_WIDTH,
    () => true
  )
}

/**
 * Mode, accent, gray tint and radius for the whole site. Themes come from the token build's own code, so every
 * choice gets the same contrast checks, and the copied command and file give a project exactly this theme.
 */
export function ThemePanel({
  labels,
  notify,
  modeSwitch,
  trigger = "button",
  open,
  onOpenChange,
}: {
  labels: ThemePanelLabels
  notify: ThemePanelNotify
  /** The site's light, dark and system switch. The panel passes the callback that re-checks the accent after a change. */
  modeSwitch: (onChange: () => void) => React.ReactNode
  /** none renders no trigger: the panel opens from open, such as from the mobile menu. */
  trigger?: "button" | "icon" | "text" | "none"
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const t = labels.theme
  const triggerProps =
    trigger === "icon"
      ? { iconOnly: true as const, "aria-label": t.trigger, title: t.trigger }
      : { "aria-label": trigger === "text" ? undefined : t.trigger }
  const [seed, setSeed] = React.useState<Seed>(DEFAULT_SEED)
  const [used, setUsed] = React.useState<Used | null>(null)
  const [copied, setCopied] = React.useState<"command" | "css" | null>(null)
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

  const loadStored = React.useCallback(() => {
    const raw = localStorage.getItem(PREFS_KEY)
    const stored = readPrefs(raw)
    const next = seedFromPrefs(stored)
    setSeed(next)
    latest.current = next
    saved.current = next
    return { raw, stored, next }
  }, [])

  React.useEffect(() => {
    const { raw, stored, next } = loadStored()
    // The stored CSS comes from the build the choices were made on; rebuild it from this build's tokens. The default
    // seed overrides nothing, so CSS, densities or malformed choices an older build left behind are cleared.
    if (!isDefaultSeed(next)) {
      evaluate(next)
        .then((css) => {
          if (localStorage.getItem(PREFS_KEY) === raw) savePrefs({ ...prefsFromSeed(next), css })
        })
        .catch(() => {})
    } else if (stored.css || stored.accent || stored.tint != null || stored.radius || "density" in stored) {
      savePrefs({ ...prefsFromSeed(DEFAULT_SEED), css: "" })
    }
  }, [evaluate, loadStored])

  const commit = async (next: Seed, result: "saved" | "reset" = "saved") => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    setSeed(next)
    latest.current = next
    try {
      const css = await evaluate(next)
      savePrefs({ ...prefsFromSeed(next), css })
      saved.current = next
      notify.theme(result)
    } catch {
      notify.theme("refused")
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
      notify.copied("commandCopied")
    } catch {
      // Clipboard refused: the label stays as it is, and a toast says why.
      notify.copyFailed()
    }
  }
  const copyCss = async () => {
    try {
      await navigator.clipboard.writeText(await exportFile())
      flash("css")
      notify.copied("cssCopied")
    } catch {
      // Clipboard refused: the label stays as it is, and a toast says why.
      notify.copyFailed()
    }
  }
  const download = async () => {
    try {
      const url = URL.createObjectURL(new Blob([await exportFile()], { type: "text/css" }))
      const link = Object.assign(document.createElement("a"), { href: url, download: "werewolf.css" })
      link.click()
      URL.revokeObjectURL(url)
      notify.download(true)
    } catch {
      // A refused seed has no file; the button stays as it is and a toast says so.
      notify.download(false)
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

  const isDesktop = useIsDesktop()

  // Because the mobile menu opens the panel from outside, the stored choices load on open as they do on a trigger press.
  const wasOpen = React.useRef(false)
  React.useEffect(() => {
    if (open && !wasOpen.current) void evaluate(loadStored().next).catch(() => {})
    wasOpen.current = !!open
  }, [open, evaluate, loadStored])

  const body = (
    <>
      <div className="flex flex-col gap-xs">
        <span className={rowLabel}>{t.mode}</span>
        {modeSwitch(() => void evaluate(latest.current).catch(() => {}))}
      </div>

      <div className="flex flex-col gap-xs">
        <span className={rowLabel}>{t.accent}</span>
        {/* Inline: the picking area sits in the sheet, no second layer to open. */}
        <ColorPicker
          variant="inline"
          aria-label={labels.accent.trigger}
          className="w-full"
          value={seed.accent}
          onValueChange={previewAccent}
          onValueCommit={(hex) => void commit({ ...latest.current, accent: hex })}
          hexLabel={labels.accent.hex}
          hexPlaceholder={labels.accent.placeholder}
          hexError={labels.accent.invalid}
          areaLabel={labels.accent.areaLabel}
          hueLabel={labels.accent.hueLabel}
          saturationLabel={labels.accent.saturationLabel}
          brightnessLabel={labels.accent.brightnessLabel}
        />
        <p className="text-sm text-text-secondary">{labels.accent.help}</p>
        {used?.notice && (
          <div className="flex flex-col gap-xs" data-slot="accent-used">
            <div className="flex items-center gap-md text-sm text-text-secondary">
              <AccentSample label={labels.accent.picked} color={used.picked} />
              <AccentSample label={labels.accent.used} color={used.used} />
            </div>
            <p className="text-sm text-text-secondary">
              {used.notice === "flipped" ? labels.accent.flipped : labels.accent.adjusted}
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
          size="md"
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
            size="md"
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
          <Button variant="solid" size="md" onClick={copyCommand}>
            {copied === "command" ? t.copied : t.copyCommand}
          </Button>
          <Button variant="secondary" size="md" onClick={copyCss}>
            {copied === "css" ? t.copied : t.copyCss}
          </Button>
          <Button variant="secondary" size="md" onClick={download}>
            {t.downloadCss}
          </Button>
        </div>
        <p className="text-sm text-text-secondary">{t.exportHelp}</p>
      </div>

      <div className="flex items-center justify-between gap-md text-sm text-text-secondary">
        <Button variant="ghost" size="md" onClick={() => void commit(DEFAULT_SEED, "reset")}>
          {t.reset}
        </Button>
        <span>{t.saved}</span>
      </div>
    </>
  )

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (next && open === undefined) void evaluate(loadStored().next).catch(() => {})
        onOpenChange?.(next)
      }}
    >
      {trigger !== "none" && (
        <SheetTrigger asChild>
          <Button variant="secondary" size="md" {...triggerProps}>
            <IconPalette size={16} aria-hidden />
            {trigger === "button" && <span className="hidden sm:inline">{t.trigger}</span>}
            {trigger === "text" && <span>{t.customize}</span>}
          </Button>
        </SheetTrigger>
      )}
      {isDesktop ? (
        <SheetContent data-slot="theme-panel" aria-label={t.trigger} aria-describedby={undefined} side="left" size="md" className="gap-md">
          <SheetTitle>{t.trigger}</SheetTitle>
          {body}
        </SheetContent>
      ) : (
        <MobileSheetContent
          data-slot="theme-panel"
          aria-label={t.trigger}
          aria-describedby={undefined}
          title={t.trigger}
          closeLabel={labels.close}
          bodyClassName="gap-md"
        >
          {body}
        </MobileSheetContent>
      )}
    </Sheet>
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
