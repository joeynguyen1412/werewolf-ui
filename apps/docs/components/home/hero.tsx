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
 * The hero is one raised panel inset from the viewport and filling the first screen under the header. The claim,
 * one sentence and the two actions sit centered at the top; below them the six dashboard blocks fan out (drawn by the
 * home scene, which gives this panel the `fan` slot to measure). With the Pro zone the aurora draws inside the panel.
 */
export function Hero({
  lang,
  copy,
  floor = false,
  fan,
}: {
  lang: Lang
  copy: HomeCopy
  floor?: boolean
  /** The empty area under the actions where the scene lays out the fan of blocks. */
  fan?: React.ReactNode
}) {
  const glued = copy.h1.after.match(/^[,.;:!?]+/)?.[0] ?? ""
  return (
    <section aria-labelledby="hero-title" className="p-sm md:p-lg lg:p-xl pin:h-full">
      <div
        data-slot="hero-panel"
        data-aurora=""
        data-grain=""
        data-effect-palette="aurora"
        className="relative isolate flex flex-col overflow-clip rounded-page border border-border bg-background-surface shadow-low lg:min-h-[calc(100dvh-var(--site-header-height,0px)-var(--spacing-xl)*2)] pin:h-full pin:min-h-0"
      >
        <div
          data-slot="hero-content"
          className={cn(
            "relative mx-auto flex w-full max-w-4xl flex-col items-center gap-xl px-lg pt-4xl text-center md:px-2xl",
            floor ? "pb-[calc(var(--spacing-5xl)*2)]" : "pb-4xl",
            "my-auto pin:my-0 pin:pb-xl",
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
              <Link href={localePath(lang, "/docs/installation")} data-glow="" data-pro-motion="magnetic">
                {copy.primary}
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href={localePath(lang, "/components")} data-pro-motion="magnetic">
                {copy.secondary}
              </Link>
            </Button>
          </div>
        </div>
        {fan}
      </div>
    </section>
  )
}
