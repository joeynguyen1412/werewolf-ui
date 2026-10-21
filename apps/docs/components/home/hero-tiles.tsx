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

function Tile({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "absolute rounded-container border border-border bg-background-surface p-md shadow-med",
        "motion-safe:animate-[hero-drift_linear_both] motion-safe:[animation-timeline:scroll()] motion-safe:[animation-range:0_100vh] pointer-coarse:animate-none",
        className,
      )}
    >
      {children}
    </div>
  )
}

export function HeroTiles({ copy }: { copy: HomeCopy["tiles"] }) {
  return (
    <div aria-hidden="true" inert className="pointer-events-none absolute inset-0 hidden lg:block">
      <Tile className="start-[4%] top-[18%] [--drift:calc(var(--spacing-3xl)*-1)]">
        <Switch size="md" label={copy.notifications} defaultChecked />
      </Tile>
      <Tile className="end-[5%] top-[16%] [--drift:calc(var(--spacing-2xl)*-1)]">
        <DataTrend label={copy.revenue} value="12.4k" trend="up" change="8%" size="sm" />
      </Tile>
      <Tile className="start-[8%] top-[52%] w-56 [--drift:calc(var(--spacing-xl)*-1)]">
        <Slider defaultValue={[64]} aria-label={copy.volume} />
      </Tile>
      <Tile className="end-[8%] top-[50%] flex items-center gap-sm [--drift:calc(var(--spacing-3xl)*-1)]">
        <Avatar alt="" size="md">
          AL
        </Avatar>
        <Badge variant="success">{copy.paid}</Badge>
      </Tile>
      <Tile className="start-[18%] top-[74%] flex items-center gap-md [--drift:calc(var(--spacing-2xl)*-1)]">
        <Checkbox defaultChecked aria-label={copy.remember} />
        <Button variant="secondary" size="sm">
          {copy.save}
        </Button>
      </Tile>
    </div>
  )
}
