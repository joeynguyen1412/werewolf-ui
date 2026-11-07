"use client"

import * as React from "react"
import { IconArrowsHorizontal, IconCheck, IconX } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import type { HomeCopy } from "@/lib/docs/home"
import { CanvasFrame } from "./canvas-frame"
import { DASHBOARD_CANVAS } from "./dashboard/data"

const STEP = 5

export function CompareNotes({ side, notes, label }: { side: "before" | "after"; notes: string[]; label: string }) {
  const Icon = side === "before" ? IconX : IconCheck
  return (
    <ul data-side={side} aria-label={label} className="flex flex-col gap-xs">
      {notes.map((note) => (
        <li key={note} className="flex items-start gap-sm text-sm text-text-secondary">
          <Icon
            size={16}
            aria-hidden
            className={cn("mt-2xs shrink-0", side === "before" ? "text-text-danger" : "text-text-success")}
          />
          {note}
        </li>
      ))}
    </ul>
  )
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
        <CompareNotes side="before" notes={labels.beforeNotes} label={labels.before} />
        <CompareNotes side="after" notes={labels.afterNotes} label={labels.after} />
      </div>
    </div>
  )
}
