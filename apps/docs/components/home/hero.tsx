import type * as React from "react"
import Link from "next/link"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import type { HomeCopy } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"
import { HeroSpecimen } from "./hero-specimen"
import { LOAD_REVEAL_ITEM } from "./reveal-item"

/**
 * The hero is one raised panel inset from the viewport (spacing-xl, 24px, from lg; less on small screens) and
 * filling the first screen under the header: the claim on the left, a measured Button on the right. The copy-prompt
 * moves to the next section, so the hero holds the headline, one sentence and its actions. With the Pro zone the
 * aurora draws inside the panel and the content keeps an empty floor below it, so no text sits on vivid color.
 */
const step = (n: number) => ({ "--reveal-step": n }) as React.CSSProperties

export function Hero({ lang, copy, floor = false }: { lang: Lang; copy: HomeCopy; floor?: boolean }) {
  return (
    <section aria-labelledby="hero-title" className="p-sm md:p-lg lg:p-xl">
      <div
        data-slot="hero-panel"
        data-aurora=""
        data-grain=""
        data-effect-palette="aurora"
        className="relative isolate flex items-center overflow-clip rounded-page border border-border bg-background-surface shadow-low lg:min-h-[calc(100dvh-var(--site-header-height,0px)-var(--spacing-xl)*2)]"
      >
        <div
          className={cn(
            "relative mx-auto grid w-full max-w-6xl items-center gap-3xl px-lg pt-4xl md:px-2xl lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]",
            floor ? "pb-[calc(var(--spacing-5xl)*2)]" : "pb-4xl",
          )}
        >
          <div data-slot="hero-content" className="flex min-w-0 flex-col items-start gap-xl">
            <h1
              id="hero-title"
              style={step(0)}
              className={cn("font-display text-display-1 text-pretty", LOAD_REVEAL_ITEM)}
            >
              {copy.h1.before}
              <span data-shimmer="">{copy.h1.shimmer}</span>
              {copy.h1.after}
            </h1>
            <p style={step(1)} className={cn("max-w-xl text-lg text-text-secondary", LOAD_REVEAL_ITEM)}>
              {copy.subhead}
            </p>
            <div style={step(2)} className={cn("flex flex-wrap gap-md", LOAD_REVEAL_ITEM)}>
              <Button asChild size="lg" variant="glossy">
                <Link href={localePath(lang, "/docs/installation")} data-glow="" data-pro-motion="magnetic">
                  {copy.primary}
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href={localePath(lang, "/components")} data-pro-motion="magnetic">{copy.secondary}</Link>
              </Button>
            </div>
          </div>
          <HeroSpecimen copy={copy.specimen} />
        </div>
      </div>
    </section>
  )
}
