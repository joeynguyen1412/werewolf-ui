"use client"

import * as React from "react"
import { IconArrowsHorizontal } from "@tabler/icons-react"

import { Badge } from "@/registry/werewolf/ui/badge"
import type { HomeCopy } from "@/lib/docs/home"

export function CompareSlider({
  before,
  after,
  labels,
}: {
  before: React.ReactNode
  after: React.ReactNode
  labels: HomeCopy["intro"]
}) {
  const [split, setSplit] = React.useState(50)
  return (
    <div data-slot="compare" style={{ "--split": `${split}%` } as React.CSSProperties} className="flex flex-col gap-sm">
      <div className="flex items-center justify-between gap-sm">
        <Badge>{labels.before}</Badge>
        <Badge variant="info">{labels.after}</Badge>
      </div>
      <div className="relative grid touch-pan-y overflow-hidden rounded-container border border-border bg-background-page has-[input:focus-visible]:focus-ring">
        <div aria-hidden="true" inert className="[grid-area:1/1] p-lg">
          {before}
        </div>
        <div
          aria-hidden="true"
          inert
          className="[grid-area:1/1] bg-background-page p-lg [clip-path:inset(0_0_0_var(--split))]"
        >
          {after}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-(--split) border-s border-border"
        >
          <span className="absolute top-1/2 start-1/2 flex size-element-md -translate-1/2 items-center justify-center rounded-full border border-border bg-background-raised shadow-med">
            <IconArrowsHorizontal size={16} className="text-icon-secondary" />
          </span>
        </div>
        <input
          type="range"
          dir="ltr"
          min={4}
          max={96}
          value={split}
          onChange={(event) => setSplit(Number(event.target.value))}
          aria-label={labels.handle}
          aria-valuetext={`${split}% ${labels.before}, ${100 - split}% ${labels.after}`}
          className="absolute inset-0 size-full cursor-ew-resize touch-pan-y appearance-none opacity-0 pointer-coarse:inset-y-auto pointer-coarse:top-1/2 pointer-coarse:h-element-xl pointer-coarse:-translate-y-1/2"
        />
      </div>
    </div>
  )
}
