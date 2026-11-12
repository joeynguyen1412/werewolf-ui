"use client"

import * as React from "react"
import {
  IconBorderCornerIos,
  IconBorderCornerPill,
  IconBorderCornerRounded,
  IconBorderCornerSquare,
  IconCheck,
  IconCopy,
} from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import { toastCopied, toastCopyFailed, toastTheme } from "@/lib/action-toasts"
import type { Dictionary } from "@/lib/dictionaries"
import type { HomeCopy } from "@/lib/docs/home"
import { PREFS_KEY, readPrefs, savePrefs, subscribePrefs } from "@/lib/site-prefs"
import {
  RADIUS_LEVELS,
  TINT_STEPS,
  hasHue,
  isDefaultSeed,
  prefsFromSeed,
  seedFromPrefs,
  themeCommand,
  type RadiusLevel,
  type Seed,
} from "@/site-kit/theme-defaults"
import { ThemePanel } from "@/components/theme-panel"
import { ThemeSwitch } from "@/components/theme-switch"
import { useReducedMotion } from "./pin"
import { SeedDemo } from "./seed-demo"
import { ACCENT_PRESETS, CONTRAST_PAIRS, contrastRows, grade, type ContrastKey } from "./seed-data"

const RADIUS_ICONS: Record<RadiusLevel, typeof IconBorderCornerSquare> = {
  sharp: IconBorderCornerSquare,
  default: IconBorderCornerRounded,
  round: IconBorderCornerIos,
  pill: IconBorderCornerPill,
}

// The color math is large, so it loads the first time a choice or the readout needs it (the theme panel does the same).
type ThemeModule = typeof import("@/site-kit/theme")
let themeModule: Promise<ThemeModule> | undefined
const loadTheme = () => (themeModule ??= import("@/site-kit/theme"))

const subscribeMode = (onChange: () => void) => {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })
  return () => observer.disconnect()
}
const currentMode = (): "dark" | "light" =>
  document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark"

/** The page's mode, kept in step with the mode switch and the system setting. */
const useMode = () => React.useSyncExternalStore(subscribeMode, currentMode, () => "dark" as const)

/** The seed the page is on: whatever the prefs store holds, from this section's controls or the theme panel. */
function useSeed(): Seed {
  const raw = React.useSyncExternalStore(
    subscribePrefs,
    () => localStorage.getItem(PREFS_KEY) ?? "",
    () => "",
  )
  return React.useMemo(() => seedFromPrefs(readPrefs(raw || null)), [raw])
}

type Point = { x: number; y: number }

const rowLabel = "text-sm font-medium text-text-primary"

/**
 * "One seed. The whole theme." The controls change the site's real theme through the same path as the theme panel
 * (the generator builds it, the override CSS goes in the prefs style element, the choice is saved), so the screen
 * beside them, the header and the rest of the page all follow. The command and the readout come from that same
 * built theme. A new accent, tint or radius spreads from where it was clicked when the browser can run a view
 * transition; otherwise, and under reduced motion, it just applies.
 */
export function SeedPlayground({
  dict,
  copy,
  dashboard,
}: {
  dict: Dictionary
  copy: HomeCopy["seed"]
  dashboard: HomeCopy["dashboard"]
}) {
  const seed = useSeed()
  const mode = useMode()
  const reduced = useReducedMotion()
  const [rows, setRows] = React.useState<Record<ContrastKey, number> | null>(null)
  const [copied, setCopied] = React.useState(false)
  const last = React.useRef<Point | null>(null)
  const flash = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const t = dict.theme
  const ids = { accent: React.useId(), tint: React.useId(), radius: React.useId() }

  React.useEffect(() => () => clearTimeout(flash.current), [])

  // The readout: ratios from the token values this seed builds in the page's current mode.
  React.useEffect(() => {
    let live = true
    loadTheme()
      .then((theme) => {
        if (live) setRows(contrastRows(theme.themeFor(seed)[mode]))
      })
      .catch(() => {
        if (live) setRows(null)
      })
    return () => {
      live = false
    }
  }, [seed, mode])

  const commit = async (next: Seed) => {
    try {
      const theme = await loadTheme()
      const built = theme.themeFor(next)
      savePrefs({ ...prefsFromSeed(next), css: isDefaultSeed(next) ? "" : theme.overrideCss(built) })
      toastTheme("saved")
    } catch {
      // The generator refused this seed: the last theme stays on.
      toastTheme("refused")
    }
  }

  const choose = (patch: Partial<Seed>) => {
    const next = { ...seed, ...patch }
    const root = document.documentElement
    const origin = last.current
    if (reduced || !origin || typeof document.startViewTransition !== "function") {
      void commit(next)
      return
    }
    // The old page stays under the new one, and the new one is revealed in a growing circle from the click.
    root.setAttribute("data-theme-wipe", "")
    const transition = document.startViewTransition(() => commit(next))
    transition.ready
      .then(() => {
        const far = Math.hypot(Math.max(origin.x, innerWidth - origin.x), Math.max(origin.y, innerHeight - origin.y))
        root.animate(
          { clipPath: [`circle(0px at ${origin.x}px ${origin.y}px)`, `circle(${far}px at ${origin.x}px ${origin.y}px)`] },
          { duration: 600, easing: "cubic-bezier(0.05, 0.7, 0.1, 1)", pseudoElement: "::view-transition-new(root)" },
        )
      })
      .catch(() => {})
    transition.finished.finally(() => root.removeAttribute("data-theme-wipe"))
  }

  // Where the last pointer press or key press landed, so a change can start from it.
  const remember = (event: React.PointerEvent | React.KeyboardEvent) => {
    if ("clientX" in event && event.clientX > 0) {
      last.current = { x: event.clientX, y: event.clientY }
      return
    }
    const box = (event.target as Element | null)?.closest("button")?.getBoundingClientRect()
    if (box) last.current = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  }

  const copyCommand = async () => {
    try {
      await navigator.clipboard.writeText(themeCommand(seed))
    } catch {
      toastCopyFailed()
      return
    }
    toastCopied("commandCopied")
    setCopied(true)
    clearTimeout(flash.current)
    flash.current = setTimeout(() => setCopied(false), 2000)
  }

  const tintOn = hasHue(seed.accent)
  const tintValue = (TINT_STEPS as readonly number[]).includes(seed["gray-tint"]) ? String(seed["gray-tint"]) : ""
  const radiusLabels: Record<RadiusLevel, string> = {
    sharp: t.radiusSharp,
    default: t.radiusDefault,
    round: t.radiusRound,
    pill: t.radiusPill,
  }

  return (
    <div data-slot="seed" className="grid items-stretch gap-xl lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div
        onPointerDownCapture={remember}
        onKeyDownCapture={remember}
        className="flex min-w-0 flex-col gap-xl rounded-container border border-border bg-background-surface p-xl"
      >
        <div className="flex flex-col gap-sm">
          <span className={rowLabel}>{t.mode}</span>
          <ThemeSwitch dict={dict.header} />
        </div>

        <div className="flex flex-col gap-sm">
          <span id={ids.accent} className={rowLabel}>
            {t.accent}
          </span>
          <div role="group" aria-labelledby={ids.accent} className="flex flex-wrap gap-md">
            {ACCENT_PRESETS.map((preset) => {
              const on = seed.accent === preset.seed
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-label={copy.accents[preset.id]}
                  aria-pressed={on}
                  title={copy.accents[preset.id]}
                  onClick={() => choose({ accent: preset.seed })}
                  className={cn(
                    "size-element-lg rounded-full border outline-hidden transition-control duration-fast ease-standard",
                    "focus-visible:focus-ring",
                    // The picked swatch wears the accent's ring, the one place a ring takes the accent (AGENTS.md).
                    on ? "border-border-strong ring-2 ring-accent" : "border-border-strong",
                    // The neutral seed is near-black in the file and drawn in the text color of the current mode.
                    preset.id === "neutral" && "bg-background-inverse",
                  )}
                  style={preset.id === "neutral" ? undefined : { backgroundColor: preset.seed }}
                />
              )
            })}
          </div>
        </div>

        <div className="flex flex-col gap-sm" data-slot="seed-tint">
          <span id={ids.tint} className={rowLabel}>
            {t.tint}
          </span>
          <ToggleGroup
            type="single"
            size="md"
            aria-labelledby={ids.tint}
            disabled={!tintOn}
            value={tintValue}
            onValueChange={(value: string) => value && choose({ "gray-tint": Number(value) })}
          >
            {TINT_STEPS.map((step) => (
              <ToggleGroupItem key={step} value={String(step)} className="font-mono">
                {step}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {tintOn ? null : <p className="text-sm text-text-secondary">{t.tintNoHue}</p>}
        </div>

        <div className="flex flex-col gap-sm" data-slot="seed-radius">
          <span id={ids.radius} className={rowLabel}>
            {t.radius}
          </span>
          <ToggleGroup
            type="single"
            size="md"
            aria-labelledby={ids.radius}
            value={seed["radius-base"]}
            onValueChange={(value: string) => value && choose({ "radius-base": value })}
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
        </div>

        <div className="flex flex-col gap-sm">
          <span className={rowLabel}>{copy.commandLabel}</span>
          <pre className="overflow-x-auto rounded-item bg-background-sunken p-md font-mono text-sm whitespace-pre-wrap text-text-primary">
            <code data-slot="seed-command">
              <span aria-hidden="true" className="text-text-tertiary">
                ${" "}
              </span>
              {themeCommand(seed)}
            </code>
          </pre>
          <div className="flex flex-wrap items-center gap-sm">
            <Button variant="secondary" size="md" onClick={() => void copyCommand()}>
              {copied ? <IconCheck size={16} aria-hidden /> : <IconCopy size={16} aria-hidden />}
              {copied ? t.copied : t.copyCommand}
            </Button>
            <ThemePanel dict={dict} trigger="text" />
          </div>
        </div>

        <div className="flex flex-col gap-sm border-t border-border pt-lg" data-slot="seed-contrast">
          <span className="text-xs text-text-tertiary">{copy.contrast.title}</span>
          {(Object.keys(CONTRAST_PAIRS) as ContrastKey[]).map((key) => {
            const ratio = rows?.[key]
            const result = ratio === undefined ? null : grade(ratio)
            return (
              <div key={key} className="flex items-center gap-md">
                <span className="flex-1 text-text-secondary">{copy.contrast[key]}</span>
                <span className="font-mono tabular-nums">{ratio === undefined ? "–" : `${ratio.toFixed(1)}:1`}</span>
                {ratio === undefined ? null : (
                  <Badge size="sm" variant={result ? "success" : "destructive"}>
                    {result ?? copy.contrast.fail}
                  </Badge>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <SeedDemo copy={copy.demo} dashboard={dashboard} />
    </div>
  )
}
