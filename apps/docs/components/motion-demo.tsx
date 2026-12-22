"use client"

import * as React from "react"

import { MOTION_PAIRS } from "@/lib/motion-pairs"
import type { Lang } from "@/lib/i18n"
import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { Switch } from "@/registry/werewolf/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"

const COPY = {
  en: {
    play: "Play",
    speed: "Speed",
    full: "Full speed",
    quarter: "Quarter speed",
    reduced: "Reduced motion",
  },
  vi: {
    play: "Chạy",
    speed: "Tốc độ",
    full: "Tốc độ thường",
    quarter: "Một phần tư",
    reduced: "Giảm chuyển động",
  },
} as const

const QUERY = "(prefers-reduced-motion: reduce)"
const subscribe = (notify: () => void) => {
  const media = window.matchMedia?.(QUERY)
  media?.addEventListener("change", notify)
  return () => media?.removeEventListener("change", notify)
}
const prefersReduced = () => window.matchMedia?.(QUERY).matches ?? false

/** One dot per duration and easing. Under reduced motion a dot is at its new place at once and only its color fades. */
export function MotionTiming({ lang }: { lang: Lang }) {
  const copy = COPY[lang]
  const [on, setOn] = React.useState(false)
  const [speed, setSpeed] = React.useState<"full" | "quarter">("full")
  const [previewReduced, setPreviewReduced] = React.useState(false)
  const systemReduced = React.useSyncExternalStore(subscribe, prefersReduced, () => false)
  const reduced = systemReduced || previewReduced

  return (
    <div className="flex flex-col gap-lg rounded-container border border-border bg-background-page p-lg text-text-primary">
      <div className="flex flex-wrap items-center gap-md">
        <Button size="sm" onClick={() => setOn((now) => !now)}>
          {copy.play}
        </Button>
        <ToggleGroup
          type="single"
          size="sm"
          aria-label={copy.speed}
          value={speed}
          onValueChange={(next: string) => {
            if (next) setSpeed(next as "full" | "quarter")
          }}
        >
          <ToggleGroupItem value="full">{copy.full}</ToggleGroupItem>
          <ToggleGroupItem value="quarter">{copy.quarter}</ToggleGroupItem>
        </ToggleGroup>
        <Switch label={copy.reduced} checked={reduced} disabled={systemReduced} onCheckedChange={setPreviewReduced} />
      </div>
      <ul className="flex list-none flex-col gap-md p-0">
        {MOTION_PAIRS.map(([duration, ease]) => (
          <li key={duration} className="grid items-center gap-x-lg gap-y-xs sm:grid-cols-[15rem_minmax(0,1fr)]">
            <span className="font-mono text-xs text-text-secondary">
              duration-{duration} ease-{ease}
            </span>
            <span aria-hidden="true" className="@container flex rounded-full bg-background-track shadow-inset">
              <span
                data-slot="motion-dot"
                data-on={on || undefined}
                className={cn(
                  "size-5 rounded-full bg-background-gray data-on:translate-x-[calc(100cqw-100%)] data-on:bg-accent",
                  reduced ? "transition-[background-color]" : "transition-[translate,background-color]"
                )}
                style={{
                  transitionDuration: `calc(var(--duration-${duration}) * ${speed === "quarter" ? 4 : 1})`,
                  transitionTimingFunction: `var(--ease-${ease})`,
                }}
              />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
