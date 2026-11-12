"use client"

import * as React from "react"
import { IconArrowsHorizontal } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import type { HomeCopy } from "@/lib/docs/home"
import { CanvasFrame } from "./canvas-frame"
import { DASHBOARD_CANVAS } from "./dashboard/data"

const STEP = 5

type Side = "before" | "after"

/**
 * Where each pin stands before it is measured (and on the server), in percent of the frame. A "before" pin belongs to
 * the left of the handle, an "after" pin to the right, and it shows only while the handle has uncovered that side.
 */
export const COMPARE_PINS: Record<Side, { x: number; y: number }[]> = {
  // The emoji headings, the colored number cards, the filter row above the table.
  before: [
    { x: 27, y: 38 },
    { x: 33, y: 27 },
    { x: 37, y: 57 },
  ],
  // The colored dots of the type card, the lead type and status in the table, the one solid action.
  after: [
    { x: 57, y: 44 },
    { x: 72, y: 78 },
    { x: 93, y: 17 },
  ],
}

/** A pin shows once the handle is this far (percent) past its place, so it never flickers at the edge. */
const PIN_MARGIN = 1.5

/** Whether the pin at `x` on `side` is uncovered with the handle at `split` percent. */
export const pinShown = (side: Side, x: number, split: number) =>
  side === "before" ? split > x + PIN_MARGIN : split < x - PIN_MARGIN

/** Where each pin stands across the frame (percent), per side, in the notes' order. */
export type PinXs = Record<Side, number[]>

const DEFAULT_XS: PinXs = {
  before: COMPARE_PINS.before.map((pin) => pin.x),
  after: COMPARE_PINS.after.map((pin) => pin.x),
}

/** Which note of each side has its pin on screen. `xs` are the measured places once the pins are on their elements. */
export const litNotes = (split: number, xs: PinXs = DEFAULT_XS): Record<Side, boolean[]> => ({
  before: xs.before.map((x) => pinShown("before", x, split)),
  after: xs.after.map((x) => pinShown("after", x, split)),
})

/** Every note lit: how the lists read with no handle to follow (server render, no script). */
export const ALL_LIT: Record<Side, boolean[]> = litNotes(50)

const rectOf = (el: Element) => el.getBoundingClientRect()
const anchorOf = (el: Element) => {
  const at = (el as HTMLElement).dataset.pinAt
  return at === "start" ? 0 : at === "end" ? 1 : 0.5
}

/**
 * Moves every pin onto the element its note talks about (`data-pin-target="before-1"` ...; `data-pin-at` "start" or "end"
 * puts the pin on the element's left or right edge instead of its middle). The screens lay out with the window, so no fixed
 * percentage stays on its element at every size: the pin is measured from the real element instead, and the
 * COMPARE_PINS percentages are only where it stands until then. The "before" targets live in the iframe, whose
 * page is laid out at the size the frame is scaled from. Returns false while a target is not there yet (the iframe
 * is still loading), so the caller can try again.
 */
export function placePins(container: HTMLElement): PinXs | null {
  const frame = rectOf(container)
  if (frame.width === 0 || frame.height === 0) return null
  const scope = container.closest<HTMLElement>('[data-slot="home-scene"], [data-slot="compare"]')
  if (!scope) return null
  const shown = [...scope.querySelectorAll("iframe")].find((el) => rectOf(el).width > 0)
  const page = shown?.contentDocument ?? null
  let placed = true
  const xs: PinXs = { before: [...DEFAULT_XS.before], after: [...DEFAULT_XS.after] }
  for (const pin of container.querySelectorAll<HTMLElement>("[data-pin]")) {
    const key = pin.dataset.pin!
    const [side, number] = key.split("-") as [Side, string]
    let x: number
    let y: number
    if (side === "before") {
      const target = page?.querySelector<HTMLElement>(`[data-pin-target="${key}"]`)
      const width = page?.documentElement.clientWidth ?? 0
      const height = page?.documentElement.clientHeight ?? 0
      if (!target || !width || !height) {
        placed = false
        continue
      }
      const box = rectOf(target)
      const at = anchorOf(target)
      x = ((box.left + box.width * at) / width) * 100
      y = ((box.top + box.height / 2) / height) * 100
    } else {
      const inside = [...scope.querySelectorAll(`[data-pin-target="${key}"]`)].find((el) => {
        const box = rectOf(el)
        return (
          box.width > 0 &&
          box.left >= frame.left - 2 &&
          box.right <= frame.right + 2 &&
          box.top >= frame.top - 2 &&
          box.bottom <= frame.bottom + 2
        )
      })
      if (!inside) {
        placed = false
        continue
      }
      const box = rectOf(inside)
      const at = anchorOf(inside)
      x = ((box.left + box.width * at - frame.left) / frame.width) * 100
      y = ((box.top + box.height / 2 - frame.top) / frame.height) * 100
    }
    pin.style.left = `${x.toFixed(2)}%`
    pin.style.top = `${y.toFixed(2)}%`
    xs[side][Number(number) - 1] = x
  }
  return placed ? xs : null
}

/**
 * The numbered marks over the screens. Decorative: the lists under the frame say the same in text. A pin fades in
 * and out as the handle passes it (opacity, a state change in place, so `duration-fast`).
 */
export function ComparePins({ lit, className }: { lit: Record<Side, boolean[]>; className?: string }) {
  return (
    <div data-slot="compare-pins" aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)}>
      {(["before", "after"] as const).flatMap((side) =>
        COMPARE_PINS[side].map((pin, index) => (
          <span
            key={`${side}-${index}`}
            data-pin={`${side}-${index + 1}`}
            data-shown={lit[side][index] ? "" : undefined}
            style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
            className={cn(
              "absolute flex size-6 -translate-1/2 items-center justify-center rounded-full border border-border-strong",
              "bg-background-inverse text-xs font-semibold text-text-inverse shadow-med",
              "opacity-0 transition-opacity duration-fast ease-standard data-shown:opacity-100",
            )}
          >
            {index + 1}
          </span>
        )),
      )}
    </div>
  )
}

/**
 * The notes under the frame, numbered like the pins. The note whose pin is on screen is emphasised by color (a darker
 * text and a tinted number), never by dimming the others: DESIGN.md 7.3 keeps text off opacity.
 */
export function CompareNotes({
  side,
  notes,
  label,
  lit = ALL_LIT[side],
}: {
  side: Side
  notes: string[]
  label: string
  /** Which notes have their pin on screen; all of them when left out. */
  lit?: boolean[]
}) {
  return (
    <ul data-side={side} aria-label={label} className="flex flex-col gap-sm">
      {notes.map((note, index) => (
        <li
          key={note}
          data-lit={lit[index] ? "" : undefined}
          className={cn(
            "group/note flex items-start gap-sm text-sm text-text-secondary",
            "transition-[color] duration-fast ease-standard data-lit:text-text-primary",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "mt-2xs flex size-5 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums",
              "transition-[color,background-color,border-color] duration-fast ease-standard",
              "border-border bg-background-surface text-text-tertiary",
              side === "before"
                ? "group-data-lit/note:border-border-red group-data-lit/note:bg-background-red group-data-lit/note:text-text-red"
                : "group-data-lit/note:border-border-green group-data-lit/note:bg-background-green group-data-lit/note:text-text-green",
            )}
          >
            {index + 1}
          </span>
          {note}
        </li>
      ))}
    </ul>
  )
}

/** How long the arrival hint takes, and how far (in percent of the frame) the handle swings each way. */
const NUDGE_MS = 2600
const NUDGE_REACH = 16
/** The hint waits this long after the frame arrives, so the reader sees the screens first. */
const NUDGE_DELAY = 900

/**
 * Moves the handle once, out and back, as a hint that it drags (Joey, 2026-11-12). `arm` starts it a moment later,
 * `interrupt` ends it for good on the first input, `cancel` only stops it (the frame left the screen before it ran).
 * Reduced motion never plays it.
 */
export function useHandleNudge(apply: (value: number) => void) {
  const latest = React.useRef(apply)
  React.useEffect(() => {
    latest.current = apply
  })
  const state = React.useRef({ timer: 0 as ReturnType<typeof setTimeout> | 0, frame: 0, played: false, touched: false })

  const stop = React.useCallback(() => {
    clearTimeout(state.current.timer || undefined)
    cancelAnimationFrame(state.current.frame)
    state.current.timer = 0
    state.current.frame = 0
  }, [])

  const arm = React.useCallback(() => {
    const current = state.current
    if (current.played || current.touched || current.timer) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    current.timer = setTimeout(() => {
      current.timer = 0
      current.played = true
      const start = performance.now()
      const tick = (now: number) => {
        const t = (now - start) / NUDGE_MS
        if (t >= 1) {
          latest.current(50)
          current.frame = 0
          return
        }
        latest.current(50 + NUDGE_REACH * Math.sin(t * Math.PI * 2) * (1 - t * 0.3))
        current.frame = requestAnimationFrame(tick)
      }
      current.frame = requestAnimationFrame(tick)
    }, NUDGE_DELAY)
  }, [])

  const cancel = React.useCallback(() => {
    // Stopped halfway, the handle is wherever it was: put it back so the hint can play again from the middle.
    const running = state.current.frame !== 0
    stop()
    if (running) {
      latest.current(50)
      state.current.played = false
    }
  }, [stop])

  const interrupt = React.useCallback(() => {
    state.current.touched = true
    stop()
  }, [stop])

  React.useEffect(() => stop, [stop])
  return React.useMemo(() => ({ arm, cancel, interrupt }), [arm, cancel, interrupt])
}

/**
 * The same screen twice in one frame: the default AI version under, the Werewolf version over it, cut at a handle the
 * reader drags (or moves with the arrow keys). The screens are decorative; the two lists under the frame carry the
 * comparison for every reader.
 */
export function ComparePair({
  before,
  after,
  labels,
}: {
  before: React.ReactNode
  after: React.ReactNode
  labels: HomeCopy["intro"]
}) {
  const [split, setSplit] = React.useState(50)
  const [dragging, setDragging] = React.useState(false)
  const areaRef = React.useRef<HTMLDivElement>(null)
  const nudge = useHandleNudge(setSplit)

  // The handle nudges once when the frame comes into view, unless the reader has already touched it.
  React.useEffect(() => {
    const node = areaRef.current
    if (!node || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) nudge.arm()
        else nudge.cancel()
      },
      { threshold: 0.6 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [nudge])

  const [xs, setXs] = React.useState<PinXs>(DEFAULT_XS)
  const lit = React.useMemo(() => litNotes(split, xs), [split, xs])

  React.useEffect(() => {
    const area = areaRef.current
    const container = area?.querySelector<HTMLElement>('[data-slot="compare-pins"]')
    if (!area || !container) return
    const place = () => {
      const placed = placePins(container)
      if (placed) setXs((current) => (JSON.stringify(current) === JSON.stringify(placed) ? current : placed))
    }
    place()
    area.addEventListener("load", place, true)
    const observer = new ResizeObserver(place)
    observer.observe(area)
    return () => {
      area.removeEventListener("load", place, true)
      observer.disconnect()
    }
  }, [])

  const moveTo = (clientX: number) => {
    const rect = areaRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return
    setSplit(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)))
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const next =
      event.key === "ArrowLeft" || event.key === "ArrowDown"
        ? split - STEP
        : event.key === "ArrowRight" || event.key === "ArrowUp"
          ? split + STEP
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? 100
              : null
    if (next === null) return
    event.preventDefault()
    nudge.interrupt()
    setSplit(Math.min(100, Math.max(0, next)))
  }

  return (
    <div data-slot="compare" className="flex flex-col gap-md">
      {/* Which side is which, over the frame so neither label covers a screen. */}
      <div className="flex items-center justify-between gap-md">
        <Badge>{labels.before}</Badge>
        <Badge variant="info">{labels.after}</Badge>
      </div>
      <div
        ref={areaRef}
        data-dragging={dragging || undefined}
        className="relative cursor-ew-resize touch-pan-y select-none"
        onPointerDown={(event) => {
          if (event.button !== 0) return
          nudge.interrupt()
          event.currentTarget.setPointerCapture(event.pointerId)
          setDragging(true)
          moveTo(event.clientX)
        }}
        onPointerMove={(event) => {
          if (dragging) moveTo(event.clientX)
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        <CanvasFrame canvas={DASHBOARD_CANVAS}>
          {/* Both screens are pictures here: no focus, no pointer, so the whole frame drags. */}
          <div aria-hidden="true" inert className="pointer-events-none relative size-full">
            <div data-side="before" className="absolute inset-0">
              {before}
            </div>
            <div data-side="after" className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
              {after}
            </div>
          </div>
        </CanvasFrame>
        <ComparePins lit={lit} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-background-inverse"
          style={{ left: `${split}%` }}
        />
        <div
          role="slider"
          tabIndex={0}
          aria-label={labels.slider}
          aria-orientation="horizontal"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(split)}
          aria-valuetext={labels.sliderValue.replace("{n}", String(Math.round(split)))}
          onKeyDown={onKeyDown}
          className={cn(
            "absolute top-1/2 flex size-element-lg -translate-1/2 items-center justify-center rounded-full",
            "border border-border bg-background-raised text-icon-primary shadow-med",
            "transition-control duration-fast ease-standard outline-hidden hover:overlay-hover focus-visible:focus-ring",
            "motion-safe:in-data-dragging:scale-pressed"
          )}
          style={{ left: `${split}%` }}
        >
          <IconArrowsHorizontal size={16} aria-hidden="true" />
        </div>
      </div>
      <div className="mt-md grid gap-lg md:grid-cols-2">
        <CompareNotes side="before" notes={labels.beforeNotes} label={labels.before} lit={lit.before} />
        <CompareNotes side="after" notes={labels.afterNotes} label={labels.after} lit={lit.after} />
      </div>
    </div>
  )
}
