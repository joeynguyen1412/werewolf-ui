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
    <div
      data-slot="compare"
      style={{ "--split": `${split}%` } as React.CSSProperties}
      className="relative grid overflow-hidden rounded-container border border-border bg-background-page has-[input:focus-visible]:focus-ring"
    >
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
      <Badge className="pointer-events-none absolute start-md top-md">{labels.before}</Badge>
      <Badge variant="info" className="pointer-events-none absolute end-md top-md">
        {labels.after}
      </Badge>
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-(--split) border-s border-border">
        <span className="absolute top-1/2 start-1/2 flex size-element-md -translate-1/2 items-center justify-center rounded-full border border-border bg-background-raised shadow-med">
          <IconArrowsHorizontal size={16} className="text-icon-secondary" />
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={split}
        onChange={(event) => setSplit(Number(event.target.value))}
        aria-label={labels.handle}
        aria-valuetext={`${split}%`}
        className="absolute inset-0 size-full cursor-ew-resize appearance-none opacity-0"
      />
    </div>
  )
}
