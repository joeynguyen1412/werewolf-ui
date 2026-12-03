import type * as React from "react"
import Link from "next/link"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import type { HomeCopy } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"
import { HeroStage } from "./hero-stage"
import { LOAD_REVEAL_ITEM } from "./reveal-item"

const step = (n: number) => ({ "--reveal-step": n }) as React.CSSProperties

// The four handles of the selection box, one on each corner, centered on the box's edge.
const HANDLES = ["-start-1 -top-1", "-end-1 -top-1", "-start-1 -bottom-1", "-end-1 -bottom-1"]

/**
 * The shimmer phrase drawn as a selected layer in a design tool: a box in the blue border with a soft blue fill and
 * a square handle on each corner (Joey, 2026-10-30). The words keep the shimmer; the box and handles are decoration.
 */
function Selection({ children }: { children: React.ReactNode }) {
  return (
    <span data-slot="hero-selection" className="relative inline-block border border-border-blue bg-background-blue px-xs">
      <span data-shimmer="">{children}</span>
      {HANDLES.map((place) => (
        <span
          key={place}
          aria-hidden="true"
          className={cn("absolute size-2 border border-border-blue bg-background-surface", place)}
        />
      ))}
    </span>
  )
}

/**
 * The canvas of a design tool (Joey, 2026-11-15): a sunken fill with a soft light from above and a grid of dots, background and border tokens only.
 * Decorative.
 */
function Backdrop() {
  return (
    <div data-slot="hero-backdrop" aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div data-slot="hero-spotlight" className="absolute inset-0" />
      <svg data-slot="hero-dots" className="absolute inset-0 size-full">
        <defs>
          <pattern id="hero-dots" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="10" cy="10" r="1" fill="var(--color-border-strong)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hero-dots)" />
      </svg>
    </div>
  )
}

const RULER_X = Array.from({ length: 13 }, (_, i) => i * 200)
const RULER_Y = Array.from({ length: 8 }, (_, i) => i * 200)

/**
 * Rulers along the top and left inner edges, as in a design tool: a tick every 8px, 50px and 100px, a number every
 * 200px (ticks are drawn in globals.css). Decorative, from md, hidden in forced colors.
 */
function Rulers() {
  return (
    <div data-slot="hero-rulers" aria-hidden="true" className="pointer-events-none absolute inset-0 hidden md:block">
      <div data-slot="hero-ruler-x" className="absolute inset-x-0 top-0 overflow-clip">
        {RULER_X.map((n) => (
          <span key={n} style={{ left: `calc(var(--ruler) + ${n}px)` }} className="absolute top-0 ps-xs font-mono text-xs leading-none text-text-tertiary">
            {n}
          </span>
        ))}
      </div>
      <div data-slot="hero-ruler-y" className="absolute inset-y-0 left-0 overflow-clip">
        {RULER_Y.map((n) => (
          <span
            key={n}
            style={{ top: `calc(var(--ruler) + ${n}px)` }}
            className="absolute left-0 pt-xs font-mono text-xs leading-none text-text-tertiary [writing-mode:vertical-rl] rotate-180"
          >
            {n}
          </span>
        ))}
      </div>
      <span data-slot="hero-ruler-corner" className="absolute top-0 left-0 bg-background-surface" />
    </div>
  )
}

export function Hero({ lang, copy }: { lang: Lang; copy: HomeCopy }) {
  const glued = copy.h1.after.match(/^[,.;:!?]+/)?.[0] ?? ""
  return (
    <section aria-labelledby="hero-title" className="px-sm pb-sm md:px-lg md:pb-lg lg:px-xl lg:pb-xl pin:h-full">
      <div
        data-slot="hero-panel"
        className="relative isolate flex flex-col overflow-clip rounded-page border border-border bg-background-sunken shadow-low lg:min-h-[calc(100dvh-var(--site-header-height,3.5rem)-var(--spacing-xl))] pin:h-full pin:min-h-0"
      >
        <Backdrop />
        <Rulers />
        <div
          data-slot="hero-layout"
          className="relative mx-auto grid w-full max-w-[96rem] flex-1 items-center gap-2xl pb-2xl md:px-2xl lg:grid-cols-2 lg:gap-3xl lg:pt-3xl pin:pb-xl still:pb-xl"
        >
          <div
            data-slot="hero-content"
            className={cn(
              "relative flex w-full min-w-0 flex-col items-center gap-xl px-lg pt-4xl text-center md:px-0 lg:items-start lg:pt-0 lg:text-start",
            )}
          >
            <h1 id="hero-title" style={step(0)} className={cn("font-display text-display-1 text-balance", LOAD_REVEAL_ITEM)}>
              {copy.h1.before}
              {/* Punctuation right after the phrase stays on its line, never at the start of the next. */}
              <span className="whitespace-nowrap">
                <Selection>{copy.h1.shimmer}</Selection>
                {glued}
              </span>
              {copy.h1.after.slice(glued.length)}
            </h1>
            <p style={step(1)} className={cn("max-w-xl text-lg text-text-secondary", LOAD_REVEAL_ITEM)}>
              {copy.subhead}
            </p>
            <div style={step(2)} className={cn("flex flex-wrap justify-center gap-md lg:justify-start", LOAD_REVEAL_ITEM)}>
              <Button asChild size="lg" variant="glossy">
                <Link href={localePath(lang, "/docs/installation")} data-pro-motion="magnetic">
                  {copy.primary}
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href={localePath(lang, "/components")} data-pro-motion="magnetic">
                  {copy.secondary}
                </Link>
              </Button>
            </div>
            {/* Plain text names under the actions (Joey, 2026-11-12): the agents `init` writes rules for. */}
            <div
              data-slot="hero-works-with"
              style={step(3)}
              className={cn("flex flex-wrap items-center justify-center gap-x-lg gap-y-xs lg:justify-start", LOAD_REVEAL_ITEM)}
            >
              <span aria-hidden="true" className="text-xs text-text-tertiary">
                {copy.worksWith.label}
              </span>
              <ul aria-label={copy.worksWith.label} className="flex flex-wrap justify-center gap-x-lg gap-y-xs lg:justify-start">
                {copy.worksWith.agents.map((agent) => (
                  <li key={agent} className="text-sm font-medium text-text-secondary">
                    {agent}
                  </li>
                ))}
              </ul>
              <p data-slot="hero-works-with-notice" className="w-full text-center text-xs text-text-tertiary lg:text-start">
                {copy.worksWith.notice}
              </p>
            </div>
          </div>
          <HeroStage lang={lang} copy={copy} />
        </div>
      </div>
    </section>
  )
}
