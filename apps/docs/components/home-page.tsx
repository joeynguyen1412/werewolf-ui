import type * as React from "react"
import Link from "next/link"

import { cn } from "@/registry/werewolf/lib/utils"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/registry/werewolf/ui/accordion"
import { Button } from "@/registry/werewolf/ui/button"
import { Inline } from "@/components/doc-view"
import { getDictionary } from "@/lib/dictionaries"
import { homeCopy, INIT_COMMAND, worksWithEnabled } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"
import { ComparePair } from "./home/compare-pair"
import { CrmAfterScreen } from "./home/crm-demo/after"
import { CrmBeforeScreen } from "./home/crm-demo/before"
import { CopyPrompt } from "./home/copy-prompt"
import { Hero } from "./home/hero"
import { InsideBento } from "./home/inside-bento"
import { ProEffects } from "./home/zone-effects"
import { ProScreens } from "./home/zone-screens"
import { Reveal } from "./home/reveal"
import { revealItem } from "./home/reveal-item"
import { ThemePlayground } from "./home/theme-playground"

/**
 * One homepage section. Sections are separated by whitespace only (no rule, no eyebrow): the heading opens the
 * section. `split` puts the head in a narrow left column beside the body from lg, for sections whose body is a
 * list or a single object.
 */
function Section({
  id,
  title,
  text,
  split = false,
  first = false,
  children,
}: {
  id: string
  title: string
  text?: React.ReactNode
  split?: boolean
  first?: boolean
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={id}>
      <Reveal
        stagger
        className={cn(
          "mx-auto grid w-full max-w-6xl gap-2xl px-md md:px-xl",
          // The first section clears the hero panel by more than the sections clear each other.
          first ? "pt-5xl pb-4xl" : "py-4xl",
          split && "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-4xl",
        )}
      >
        <div className="flex min-w-0 flex-col gap-md">
          <h2 id={id} {...revealItem(0)} className="max-w-3xl font-display text-display-2 text-pretty">
            {title}
          </h2>
          {text && (
            <div {...revealItem(1)} className="max-w-2xl text-md text-text-secondary">
              {text}
            </div>
          )}
        </div>
        <div {...revealItem(text ? 2 : 1)} className="min-w-0">
          {children}
        </div>
      </Reveal>
    </section>
  )
}

export function HomePage({
  lang,
  tokenNames,
  proZone = false,
}: {
  lang: Lang
  tokenNames: ReadonlySet<string>
  proZone?: boolean
}) {
  const dict = getDictionary(lang)
  const c = homeCopy(lang)
  const inline = (text: string) => <Inline text={text} lang={lang} tokenNames={tokenNames} />
  return (
    <main className="flex flex-col pl-safe-left pr-safe-right">
      <ProEffects enabled={proZone} stylesheet={false} motion />
      <Hero lang={lang} copy={c} floor={proZone} />

      {worksWithEnabled() && <p className="px-md py-lg text-center text-sm text-text-secondary">{c.worksWith}</p>}

      <Section
        id="setup"
        title={c.setup.title}
        split
        first
        text={
          <div className="flex flex-col gap-md">
            <p>{c.prompt.lead}</p>
            <p className="text-sm">
              {c.prompt.terminal} <code className="font-mono text-text-primary">{INIT_COMMAND}</code>
            </p>
          </div>
        }
      >
        <CopyPrompt copy={c.prompt} />
      </Section>

      <Section id="compare" title={c.intro.title} text={c.intro.text}>
        <ComparePair before={<CrmBeforeScreen />} after={<CrmAfterScreen lang={lang} />} labels={c.intro} />
      </Section>

      <Section id="inside" title={c.inside.title}>
        <InsideBento lang={lang} copy={c.inside} />
      </Section>

      <Section id="theme" title={c.playground.title} text={c.playground.text}>
        <ThemePlayground dict={dict} copy={c.demoUi} />
      </Section>

      <Section id="pro" title={c.pro.title} text={c.pro.text}>
        <ProScreens lang={lang} enabled={proZone} copy={c.pro} />
      </Section>

      <Section id="faq" title={c.faq.title} split>
        <Accordion headingLevel={3}>
          {c.faq.items.map((item, index) => (
            <AccordionItem key={item.q} value={`q${index}`}>
              <AccordionTrigger>{item.q}</AccordionTrigger>
              <AccordionContent>
                <p className="text-text-secondary">{inline(item.a)}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>

      <section aria-labelledby="final" className="px-md pt-4xl pb-5xl text-center md:px-xl">
        <Reveal stagger className="mx-auto flex max-w-4xl flex-col items-center gap-2xl">
          <h2 id="final" {...revealItem(0)} className="font-display text-display-1 text-pretty">
            {c.h1.before}
            <span data-shimmer="">{c.h1.shimmer}</span>
            {c.h1.after}
          </h2>
          <div {...revealItem(1)}>
            <Button asChild size="lg" variant="glossy">
              <Link href={localePath(lang, "/docs/installation")} data-glow="" data-pro-motion="magnetic">
                {c.banner.cta}
              </Link>
            </Button>
          </div>
        </Reveal>
      </section>
    </main>
  )
}
