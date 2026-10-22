import Link from "next/link"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { INIT_COMMAND, type HomeCopy } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"
import { CopyPrompt } from "./copy-prompt"
import { HeroSpecimen } from "./hero-specimen"

/**
 * Specimen hero (docs/specs/2026-10-22-homepage-specimen-design.md): the claim on the left, a measured Button on the
 * right, the copy-prompt card under both. With the Pro zone the aurora gets an empty floor below the content, so
 * no text sits on vivid color; without it the section ends with its content.
 */
export function Hero({ lang, copy, floor = false }: { lang: Lang; copy: HomeCopy; floor?: boolean }) {
  return (
    <section
      aria-labelledby="hero-title"
      data-aurora=""
      data-grain=""
      data-effect-palette="aurora"
      className={cn(
        "relative isolate -mt-[var(--site-header-height,0px)] pt-[calc(var(--site-header-height,0px)+var(--spacing-4xl))]",
        floor ? "pb-[calc(var(--spacing-5xl)*2)]" : "pb-4xl",
      )}
    >
      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-3xl px-md md:px-xl">
        <div className="grid items-center gap-3xl lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div data-slot="hero-content" className="flex flex-col items-start gap-lg">
            <Badge>{copy.eyebrow}</Badge>
            <h1 id="hero-title" className="font-display text-display-1 text-balance">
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
            <p className="text-sm text-text-secondary">
              {copy.prompt.terminal} <code className="font-mono text-text-primary">{INIT_COMMAND}</code>
            </p>
          </div>
          <HeroSpecimen copy={copy.specimen} />
        </div>
        <CopyPrompt copy={copy.prompt} />
      </div>
    </section>
  )
}
