import type * as React from "react"
import Link from "next/link"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import type { HomeCopy } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"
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
 * The hero's backdrop (Joey, 2026-10-30): a light from above on the panel and a blueprint grid under it, fine lines
 * with a cross at every crossing, lit where the light falls and fading out below. Neutral token colors. With the Pro
 * zone the aurora draws over it too (back on 2026-10-31).
 */
function Blueprint() {
  return (
    <div data-slot="hero-backdrop" aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div data-slot="hero-spotlight" className="absolute inset-0" />
      <svg data-slot="hero-grid" className="absolute inset-0 size-full">
        <defs>
          <pattern id="hero-blueprint" width="32" height="32" x="50%" patternUnits="userSpaceOnUse">
            <path d="M16 0V32M0 16H32" fill="none" stroke="var(--color-border)" strokeWidth="1" />
            <path d="M16 11V21M11 16H21" fill="none" stroke="var(--color-border-strong)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hero-blueprint)" />
      </svg>
    </div>
  )
}

/**
 * The hero is one raised panel inset from the viewport and filling the first screen under the header, over the
 * blueprint backdrop. The claim, one sentence, the two actions and the agents it works with sit centered at the top; below them the six
 * dashboard blocks fan out (drawn by the home scene, which gives this panel the `fan` slot to measure).
 */
export function Hero({
  lang,
  copy,
  fan,
}: {
  lang: Lang
  copy: HomeCopy
  /** The empty area under the actions where the scene lays out the fan of blocks. */
  fan?: React.ReactNode
}) {
  const glued = copy.h1.after.match(/^[,.;:!?]+/)?.[0] ?? ""
  return (
    <section aria-labelledby="hero-title" className="px-sm pb-sm md:px-lg md:pb-lg lg:px-xl lg:pb-xl pin:h-full">
      <div
        data-slot="hero-panel"
        data-aurora=""
        data-grain=""
        data-effect-palette="aurora"
        className="relative isolate flex flex-col overflow-clip rounded-page border border-border bg-background-surface shadow-low lg:min-h-[calc(100dvh-var(--site-header-height,0px)-var(--spacing-xl))] pin:h-full pin:min-h-0"
      >
        <Blueprint />
        <div
          data-slot="hero-content"
          className={cn(
            "relative mx-auto flex w-full max-w-4xl flex-col items-center gap-xl px-lg pt-4xl text-center md:px-2xl",
            "my-auto pb-2xl md:pb-4xl pin:my-0 pin:pb-xl still:my-0 still:pb-xl",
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
          <div style={step(2)} className={cn("flex flex-wrap justify-center gap-md", LOAD_REVEAL_ITEM)}>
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
            className={cn("flex flex-wrap items-center justify-center gap-x-lg gap-y-xs", LOAD_REVEAL_ITEM)}
          >
            <span aria-hidden="true" className="text-xs text-text-tertiary">
              {copy.worksWith.label}
            </span>
            <ul aria-label={copy.worksWith.label} className="flex flex-wrap justify-center gap-x-lg gap-y-xs">
              {copy.worksWith.agents.map((agent) => (
                <li key={agent} className="text-sm font-medium text-text-secondary">
                  {agent}
                </li>
              ))}
            </ul>
          </div>
        </div>
        {fan}
      </div>
    </section>
  )
}
