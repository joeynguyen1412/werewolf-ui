"use client"

import * as React from "react"

import { Badge } from "@/registry/werewolf/ui/badge"
import { Button, type ButtonProps } from "@/registry/werewolf/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import { cn } from "@/registry/werewolf/lib/utils"
import type { HomeCopy } from "@/lib/docs/home"
import { useReducedMotion } from "./pin"
import { Reveal } from "./reveal"
import { revealItem } from "./reveal-item"

type Output = "web" | "ios" | "android"

/** The variants the spec box turns through, in order. Only the ones the Button spec lists are used. */
export const PLATFORM_VARIANTS = ["solid", "secondary", "soft", "destructive"] as const

/** How long each variant stays when the spec box turns by itself, in ms. */
export const PLATFORMS_STEP = 3200

const pascal = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

const OUTPUTS: {
  id: Output
  name: string
  file: string
  size: ButtonProps["size"]
}[] = [
  { id: "web", name: "React", file: "button.tsx", size: "md" },
  { id: "ios", name: "SwiftUI", file: "WerewolfButton.swift", size: "lg" },
  {
    id: "android",
    name: "Jetpack Compose",
    file: "WerewolfButton.kt",
    size: "lg",
  },
]

/** The one line of code each output shows for a variant. `solid` is the default, so it names no variant. */
export function platformCode(output: Output, variant: string) {
  const solid = variant === "solid"
  if (output === "web") return solid ? "<Button>Save</Button>" : `<Button variant="${variant}">Save</Button>`
  if (output === "ios")
    return solid
      ? 'WerewolfButton(action: { save() }) { Text("Save") }'
      : `WerewolfButton(variant: .${variant}, action: { save() }) { Text("Save") }`
  return solid
    ? 'WerewolfButton(onClick = { save() }) { Text("Save") }'
    : `WerewolfButton(variant = WerewolfButtonVariant.${pascal(variant)}, onClick = { save() }) { Text("Save") }`
}

const WIRE_HEIGHT = 72
/** The three lines leave the spec box this far apart (px), centered on it. */
const WIRE_SPREAD = 25
const WIRE_STEM = 25
const WIRE_BEND = 37
const WIRE_RADIUS = 12
const WIRE_END = 68
const WIRE_STROKE = "var(--color-border-control)"

/** One line from the spec box down to an output: down, along, down, with rounded corners; straight when aligned. */
function wirePath(from: number, to: number) {
  if (Math.abs(from - to) < 2) return `M${from} 0 V${WIRE_END}`
  const way = to < from ? -1 : 1
  return [
    `M${from} 0 V${WIRE_STEM}`,
    `Q${from} ${WIRE_BEND} ${from + way * WIRE_RADIUS} ${WIRE_BEND}`,
    `H${to - way * WIRE_RADIUS}`,
    `Q${to} ${WIRE_BEND} ${to} ${WIRE_BEND + WIRE_RADIUS}`,
    `V${WIRE_END}`,
  ].join(" ")
}

/**
 * One connector: a 1.5px rounded line with an arrowhead on its output, and a dot that travels along it (drawn only
 * with motion allowed). Lines are drawn in real pixels, measured from the boxes they join, never stretched.
 */
function Connector({ from, to, delay }: { from: number; to: number; delay: number }) {
  const d = wirePath(from, to)
  const stroke = {
    fill: "none",
    stroke: WIRE_STROKE,
    strokeWidth: 1.5,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const
  return (
    <>
      <path d={d} {...stroke} />
      <path d={`M${to - 5.5} ${WIRE_END - 4} L${to} ${WIRE_END + 1.5} L${to + 5.5} ${WIRE_END - 4}`} {...stroke} />
      <circle r="3" fill="var(--color-text-primary)" opacity="0" className="hidden motion-safe:block">
        <animateMotion dur="2.4s" begin={`${delay}s`} repeatCount="indefinite" path={d} />
        <animate
          attributeName="opacity"
          values="0;1;1;0"
          keyTimes="0;0.1;0.85;1"
          dur="2.4s"
          begin={`${delay}s`}
          repeatCount="indefinite"
        />
      </circle>
    </>
  )
}

type Wires = { width: number; source: number; targets: number[] }

/**
 * "One spec. Web, iOS and Android." The Button spec in one box, three lines down to its outputs. The variant in the
 * spec box decides what every output shows: the code, and the real Button above it. The variants turn by
 * themselves until the reader picks one, and stand still under reduced motion.
 */
export function Platforms({
  copy,
  counts,
  variants,
  installs,
}: {
  copy: HomeCopy["platforms"]
  /** Components in all, and how many of them also come in Vue, Svelte and Angular and generate for iOS and Android. */
  counts: { components: number; vue: number; svelte: number; angular: number; native: number }
  /** The Button spec's variants; those the box turns through are picked out of them. */
  variants: readonly string[]
  installs: Record<Output, string>
}) {
  const order = PLATFORM_VARIANTS.filter((value) => variants.includes(value))
  const [index, setIndex] = React.useState(0)
  const [auto, setAuto] = React.useState(true)
  const [onScreen, setOnScreen] = React.useState(false)
  const reduced = useReducedMotion()
  const label = React.useId()
  const section = React.useRef<HTMLElement>(null)
  const area = React.useRef<HTMLDivElement>(null)
  const specBox = React.useRef<HTMLDivElement>(null)
  const grid = React.useRef<HTMLDivElement>(null)
  const [wires, setWires] = React.useState<Wires | null>(null)
  const variant = order[index] ?? order[0] ?? "solid"

  React.useEffect(() => {
    const node = section.current
    if (!node || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver((entries) => setOnScreen(entries.some((entry) => entry.isIntersecting)))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const turning = auto && onScreen && !reduced && order.length > 1
  React.useEffect(() => {
    if (!turning) return
    const timer = setInterval(() => setIndex((current) => (current + 1) % order.length), PLATFORMS_STEP)
    return () => clearInterval(timer)
  }, [turning, order.length])

  React.useEffect(() => {
    const box = area.current
    const spec = specBox.current
    const outputs = grid.current
    if (!box || !spec || !outputs) return
    const measure = () => {
      const frame = box.getBoundingClientRect()
      if (frame.width === 0) return setWires(null)
      const centre = (el: Element) => {
        const rect = el.getBoundingClientRect()
        return Math.round(rect.left + rect.width / 2 - frame.left)
      }
      const next: Wires = {
        width: Math.round(frame.width),
        source: centre(spec),
        targets: [...outputs.querySelectorAll('[data-slot="platform-output"]')].map(centre),
      }
      setWires((current) => (current && JSON.stringify(current) === JSON.stringify(next) ? current : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    observer.observe(spec)
    observer.observe(outputs)
    return () => observer.disconnect()
  }, [])

  const fallback = [0.1667, 0.5, 0.8333].map((share) => Math.round(share * 1000))
  const width = wires?.width ?? 1000
  const source = wires?.source ?? 500
  const targets = wires?.targets.length === 3 ? wires.targets : fallback

  return (
    <section
      ref={section}
      aria-labelledby="platforms"
      data-slot="platforms"
      data-below-fold=""
      className="mx-auto w-full max-w-6xl px-md py-5xl md:px-xl"
    >
      <Reveal stagger className="flex flex-col items-center gap-md pb-3xl text-center">
        <h2 id="platforms" {...revealItem(0)} className="font-display text-display-2 text-pretty">
          {copy.title}
        </h2>
        <p {...revealItem(1)} className="max-w-2xl text-md text-text-secondary text-pretty">
          {copy.text.replace("{n}", String(counts.components)).replace("{vue}", String(counts.vue)).replace("{svelte}", String(counts.svelte)).replace("{angular}", String(counts.angular)).replace("{native}", String(counts.native))}
        </p>
      </Reveal>

      <div className="flex flex-col items-center">
        <div
          ref={specBox}
          data-slot="platform-spec"
          className="flex w-full max-w-xl flex-col rounded-shell bg-background-surface ring-1 ring-border shadow-high"
        >
          <div className="flex items-center justify-between gap-md border-b border-border px-lg py-sm">
            <span className="font-mono text-sm text-text-secondary">{copy.specFile.replace("{name}", "button")}</span>
            <Badge variant="outline" size="sm">
              {copy.source}
            </Badge>
          </div>
          <div className="grid grid-cols-[auto_1fr] items-center gap-x-xl gap-y-md p-lg">
            <span className="font-mono text-sm text-text-tertiary">{copy.fields.name}</span>
            <span className="font-mono text-sm">button</span>
            <span id={label} className="font-mono text-sm text-text-tertiary max-sm:col-span-2">
              {copy.fields.variant}
            </span>
            <ToggleGroup
              type="single"
              size="sm"
              aria-labelledby={label}
              value={variant}
              onValueChange={(value: string) => {
                if (!value) return
                setAuto(false)
                setIndex(order.indexOf(value as (typeof order)[number]))
              }}
              className="max-w-full flex-nowrap justify-self-start overflow-x-auto gap-2xs rounded-element border border-border bg-background-sunken p-2xs shadow-inset max-sm:col-span-2"
            >
              {order.map((value) => (
                <ToggleGroupItem
                  key={value}
                  value={value}
                  className="shrink-0 rounded-item font-mono text-text-secondary max-sm:px-sm max-sm:text-xs data-[state=on]:surface-seat data-[state=on]:text-text-primary"
                >
                  {value}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <span className="font-mono text-sm text-text-tertiary">{copy.fields.native}</span>
            <span className="flex flex-wrap gap-sm">
              <Badge variant="info" size="sm" dot>
                {copy.native.ios}
              </Badge>
              <Badge variant="info" size="sm" dot>
                {copy.native.android}
              </Badge>
            </span>
          </div>
        </div>

        <div ref={area} aria-hidden="true" className="hidden h-18 w-full min-[1040px]:block">
          <svg
            width={width}
            height={WIRE_HEIGHT}
            viewBox={`0 0 ${width} ${WIRE_HEIGHT}`}
            className={cn("block overflow-visible", !wires && "invisible")}
          >
            {targets.map((to, i) => (
              <Connector key={i} from={source + (i - 1) * WIRE_SPREAD} to={to} delay={i * 0.8} />
            ))}
          </svg>
        </div>

        <div
          ref={grid}
          className="mt-xl grid w-full gap-lg [grid-template-columns:repeat(auto-fit,minmax(min(20rem,100%),1fr))] min-[1040px]:mt-0"
        >
          {OUTPUTS.map(({ id, name, file, size }) => (
            <div
              key={id}
              data-slot="platform-output"
              data-platform={id}
              className="flex min-w-0 flex-col overflow-clip rounded-container surface-panel"
            >
              <div className="flex items-center justify-between gap-md border-b border-border px-lg py-md">
                <span className="text-md font-medium text-text-primary">{name}</span>
                <span className="font-mono text-xs text-text-secondary">{file}</span>
              </div>
              <div className="flex h-33 flex-col items-center justify-center gap-md bg-background-page">
                <div inert>
                  <Button variant={variant as ButtonProps["variant"]} size={size}>
                    Save
                  </Button>
                </div>
                <span className="font-mono text-xs text-text-tertiary">
                  {id === "web" ? copy.sizes.web : copy.sizes.native}
                </span>
              </div>
              <div
                data-slot="platform-code"
                className="min-h-23 flex-1 border-t border-border p-lg font-mono text-sm break-words"
              >
                {platformCode(id, variant)}
              </div>
              <div className="border-t border-border px-lg py-md font-mono text-xs break-words text-text-secondary">
                <span className="text-text-tertiary">$ </span>
                {installs[id]}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
