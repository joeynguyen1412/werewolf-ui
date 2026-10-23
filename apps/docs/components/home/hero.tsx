import Link from "next/link"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import type { HomeCopy } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"
import { HeroSpecimen } from "./hero-specimen"

/**
 * The hero is one raised panel inset from the viewport (spacing-xl, 24px, from lg; less on small screens) and
 * filling the first screen under the header: the claim on the left, a measured Button on the right. The copy-prompt
 * moves to the next section, so the hero holds the headline, one sentence and its actions. With the Pro zone the
 * aurora draws inside the panel and the content keeps an empty floor below it, so no text sits on vivid color.
 */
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
            <h1 id="hero-title" className="font-display text-display-1 text-pretty">
              {copy.h1.before}
              <span data-shimmer="">{copy.h1.shimmer}</span>
              {copy.h1.after}
            </h1>
            <p className="max-w-xl text-lg text-text-secondary">{copy.subhead}</p>
            <div className="flex flex-wrap gap-md">
              <Button asChild size="lg" variant="glossy">
                <Link href={localePath(lang, "/docs/installation")} data-glow="">
                  {copy.primary}
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href={localePath(lang, "/components")}>{copy.secondary}</Link>
              </Button>
            </div>
          </div>
          <HeroSpecimen copy={copy.specimen} />
        </div>
      </div>
    </section>
  )
}
