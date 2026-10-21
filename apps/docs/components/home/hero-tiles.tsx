import type * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { DataTrend } from "@/registry/werewolf/ui/data-trend"
import { Slider } from "@/registry/werewolf/ui/slider"
import { Switch } from "@/registry/werewolf/ui/switch"
import type { HomeCopy } from "@/lib/docs/home"

const gutter = {
  start: "end-[calc(50%+var(--container-3xl)/2+var(--spacing-xl))]",
  end: "start-[calc(50%+var(--container-3xl)/2+var(--spacing-xl))]",
}

function Tile({
  side,
  className,
  children,
}: {
  side: keyof typeof gutter
  className: string
  children: React.ReactNode
}) {
  return (
    <div
      data-slot="hero-tile"
      className={cn(
        "absolute w-max max-w-[calc(50%-var(--container-3xl)/2-var(--spacing-xl)*2)] rounded-container border border-border bg-background-surface p-md shadow-med",
        "motion-safe:supports-[animation-timeline:scroll()]:animate-[hero-drift_linear_both] motion-safe:supports-[animation-timeline:scroll()]:[animation-timeline:scroll(root)] motion-safe:supports-[animation-timeline:scroll()]:[animation-range:0_100vh] pointer-coarse:animate-none",
        gutter[side],
        className,
      )}
    >
      {children}
    </div>
  )
}

export function HeroTiles({ copy }: { copy: HomeCopy["tiles"] }) {
  return (
    <div aria-hidden="true" inert className="pointer-events-none absolute inset-0 hidden xl:block">
      <Tile side="start" className="top-[22%] [--drift:calc(var(--spacing-3xl)*-1)]">
        <Switch size="md" label={copy.notifications} defaultChecked />
      </Tile>
      <Tile side="end" className="top-[20%] [--drift:calc(var(--spacing-2xl)*-1)]">
        <DataTrend label={copy.revenue} value="12.4k" trend="up" change="8%" size="sm" />
      </Tile>
      <Tile side="start" className="top-[40%] w-56 [--drift:calc(var(--spacing-xl)*-1)]">
        <Slider defaultValue={[64]} aria-label={copy.volume} />
      </Tile>
      <Tile side="end" className="top-[44%] flex items-center gap-sm [--drift:calc(var(--spacing-3xl)*-1)]">
        <Avatar alt="" size="md">
          AL
        </Avatar>
        <Badge variant="success">{copy.paid}</Badge>
      </Tile>
      <Tile side="start" className="top-[54%] flex items-center gap-md [--drift:calc(var(--spacing-2xl)*-1)]">
        <Checkbox defaultChecked aria-label={copy.remember} />
        <Button variant="secondary" size="sm">
          {copy.save}
        </Button>
      </Tile>
    </div>
  )
}
