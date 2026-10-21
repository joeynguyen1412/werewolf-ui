import Link from "next/link"

import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { INIT_COMMAND, type HomeCopy } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"
import { CopyPrompt } from "./copy-prompt"
import { HeroTiles } from "./hero-tiles"

export function Hero({ lang, copy }: { lang: Lang; copy: HomeCopy }) {
  return (
    <section
      aria-labelledby="hero-title"
      data-aurora=""
      data-grain=""
      data-effect-palette="aurora"
      className="relative isolate -mt-[var(--site-header-height,0px)] grid grid-rows-[2fr_1fr] px-md pt-[calc(var(--site-header-height,0px)+var(--spacing-4xl))] pb-[calc(var(--site-header-height,0px)/2+var(--spacing-4xl))] text-center md:px-xl"
    >
      <div data-slot="hero-content" className="relative flex w-full flex-col items-center gap-lg">
        <Badge>{copy.eyebrow}</Badge>
        <h1 id="hero-title" className="max-w-3xl text-heading-1">
          {copy.h1.before}
          <span data-shimmer="">{copy.h1.shimmer}</span>
          {copy.h1.after}
        </h1>
        <p className="max-w-2xl text-md text-text-secondary">{copy.subhead}</p>
        <CopyPrompt copy={copy.prompt} />
        <div className="flex flex-wrap justify-center gap-md">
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
      <HeroTiles copy={copy.tiles} />
    </section>
  )
}
