"use client"

import * as React from "react"
import { IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { Input } from "@/registry/werewolf/ui/input"
import { Kbd } from "@/registry/werewolf/ui/kbd"
import { Progress } from "@/registry/werewolf/ui/progress"
import { Slider } from "@/registry/werewolf/ui/slider"
import { Spinner } from "@/registry/werewolf/ui/spinner"
import { Switch } from "@/registry/werewolf/ui/switch"
import type { HomeCopy } from "@/lib/docs/home"

type Demo = HomeCopy["inside"]["demo"]

// Three rows of real registry components, all at size md (the default step) so no row mixes neighbouring steps.
// Width-filling controls (Input, Progress, Slider) sit in a fixed-width box so they never spill over a neighbour.
function rows(d: Demo): React.ReactNode[][] {
  return [
    [
      <Button key="save" size="md">
        {d.button}
      </Button>,
      <Badge key="done" variant="success">
        {d.done}
      </Badge>,
      <Switch key="switch" size="md" defaultChecked aria-label={d.switch} />,
      <Checkbox key="check" defaultChecked aria-label={d.checkbox} />,
      <Kbd key="kbd" size="md">
        ⌘K
      </Kbd>,
      <Avatar key="avatar" size="md" alt="">
        AL
      </Avatar>,
      <Button key="invite" size="md" variant="secondary">
        {d.invite}
      </Button>,
    ],
    [
      <div key="search" className="w-48 shrink-0">
        <Input size="md" placeholder={d.search} />
      </div>,
      <Badge key="new" variant="info">
        {d.fresh}
      </Badge>,
      <div key="progress" className="w-40 shrink-0">
        <Progress size="md" value={64} aria-label={d.progress} />
      </div>,
      <div key="slider" className="w-40 shrink-0">
        <Slider defaultValue={[40]} aria-label={d.progress} />
      </div>,
      <Spinner key="spinner" size="md" />,
      <Badge key="mit" variant="outline">
        MIT
      </Badge>,
    ],
    [
      <Avatar key="kn" size="md" color="blue" alt="">
        KN
      </Avatar>,
      <Button key="glossy" size="md" variant="glossy">
        {d.button}
      </Button>,
      <Badge key="due" variant="warning">
        {d.due}
      </Badge>,
      <Checkbox key="check2" aria-label={d.checkbox} />,
      <Switch key="switch2" size="md" aria-label={d.switch} />,
      <Kbd key="esc" size="md">
        Esc
      </Kbd>,
      <Button key="ghost" size="md" variant="ghost">
        {d.invite}
      </Button>,
    ],
  ]
}

/**
 * The Components cell: rows of real components drifting sideways in a loop, alternate rows the other way, under a
 * fade from the cell's surface at the top to clear at the bottom, so the cell title reads on top. Decorative and
 * inert. Motion stops under reduced motion and pauses on hover or with the pause button (moving content longer
 * than five seconds needs a way to stop it). Render it before the title in the cell, so the title paints above.
 */
export function ComponentsMarquee({ copy }: { copy: Demo }) {
  const [paused, setPaused] = React.useState(false)
  return (
    <>
      <div
        aria-hidden="true"
        inert
        data-slot="components-marquee"
        className="pointer-events-none absolute inset-x-0 bottom-xl flex flex-col gap-lg mask-fade-x"
      >
        {rows(copy).map((items, index) => (
          <div
            key={index}
            data-marquee-row=""
            data-paused={paused || undefined}
            className={cn(
              "flex w-max animate-marquee group-hover/cell:[animation-play-state:paused] data-paused:[animation-play-state:paused]",
              index % 2 === 1 && "[animation-direction:reverse]",
            )}
          >
            {/* The set twice, each with trailing space equal to the gap, so moving by half the width loops cleanly. */}
            {[0, 1].map((copyIndex) => (
              <div key={copyIndex} className="flex shrink-0 items-center gap-xl pe-xl">
                {items}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 fade-surface-down" />
      <Button
        variant="ghost"
        size="sm"
        iconOnly
        aria-label={paused ? copy.play : copy.pause}
        onClick={() => setPaused((value) => !value)}
        className="absolute end-md top-md motion-reduce:hidden"
      >
        {paused ? <IconPlayerPlay size={16} aria-hidden /> : <IconPlayerPause size={16} aria-hidden />}
      </Button>
    </>
  )
}
