import type * as React from "react"
import Link from "next/link"
import { IconChevronRight } from "@tabler/icons-react"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/registry/werewolf/ui/accordion"
import { Button } from "@/registry/werewolf/ui/button"
import { Inline } from "@/components/doc-view"
import { getDictionary } from "@/lib/dictionaries"
import { h1Text, homeCopy, worksWithEnabled } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"
import { CompareSlider } from "./home/compare-slider"
import { GenericScreen, WerewolfScreen } from "./home/compare-screens"
import { Hero } from "./home/hero"
import { InsideBento } from "./home/inside-bento"
import { ProEffects } from "./home/zone-effects"
import { ProEffectsPreload } from "./home/zone-effects-preload"
import { ProScreens } from "./home/zone-screens"
import { Reveal } from "./home/reveal"
import { ThemePlayground } from "./home/theme-playground"

function Section({
  id,
  eyebrow,
  title,
  text,
  children,
}: {
  id: string
  eyebrow: string
  title: string
  text?: string
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={id} className="border-t border-border">
      <Reveal className="mx-auto flex w-full max-w-6xl flex-col gap-xl px-md py-4xl md:px-xl">
        <div className="flex flex-col gap-sm">
          <p className="flex items-center gap-xs text-sm font-medium text-text-secondary">
            {eyebrow}
            <IconChevronRight size={16} aria-hidden className="text-icon-secondary" />
          </p>
          <h2 id={id} className="max-w-3xl text-heading-2">
            {title}
          </h2>
          {text && <p className="max-w-2xl text-md text-text-secondary">{text}</p>}
        </div>
        {children}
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
      <ProEffects enabled={proZone} />
      <ProEffectsPreload enabled={proZone} />
      <Hero lang={lang} copy={c} />

      {worksWithEnabled() && (
        <p className="border-t border-border px-md py-lg text-center text-sm text-text-secondary">{c.worksWith}</p>
      )}

      <Section id="compare" eyebrow={c.intro.eyebrow} title={c.intro.title} text={c.intro.text}>
        <CompareSlider
          before={<GenericScreen copy={c.demoUi.card} />}
          after={<WerewolfScreen copy={c.demoUi.card} />}
          labels={c.intro}
        />
      </Section>

      <Section id="inside" eyebrow={c.inside.eyebrow} title={c.inside.title}>
        <InsideBento lang={lang} copy={c.inside} tokenNames={tokenNames} />
      </Section>

      <Section id="theme" eyebrow={c.playground.eyebrow} title={c.playground.title} text={c.playground.text}>
        <ThemePlayground dict={dict} copy={c.demoUi} />
      </Section>

      <Section id="pro" eyebrow={c.pro.eyebrow} title={c.pro.title} text={c.pro.text}>
        <ProScreens lang={lang} enabled={proZone} copy={c.pro} />
      </Section>

      <Section id="guides" eyebrow={c.guides.eyebrow} title={c.guides.title}>
        <ul className="grid gap-lg md:grid-cols-3">
          {c.guides.cards.map((card) => (
            <li key={card.href}>
              <Link
                href={localePath(lang, card.href)}
                className="flex h-full flex-col gap-xs rounded-container border border-border bg-background-surface p-lg outline-hidden transition-control duration-fast ease-standard hover:overlay-hover focus-visible:focus-ring"
              >
                <span className="flex items-center justify-between text-md font-medium text-text-primary">
                  {card.title}
                  <IconChevronRight size={16} aria-hidden className="text-icon-secondary" />
                </span>
                <span className="text-sm text-text-secondary">{card.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="faq" eyebrow={c.faq.eyebrow} title={c.faq.title}>
        <Accordion headingLevel={3} className="max-w-3xl">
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

      <section
        aria-labelledby="final"
        data-aurora=""
        data-grain=""
        data-effect-palette="aurora"
        className="relative isolate border-t border-border px-md pt-4xl pb-[calc(var(--spacing-5xl)*2)] text-center md:px-xl"
      >
        <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-lg">
          <h2 id="final" className="text-heading-1">
            {h1Text(c)}
          </h2>
          <Button asChild size="lg" variant="glossy">
            <Link href={localePath(lang, "/docs/installation")} data-glow="">
              {c.banner.cta}
            </Link>
          </Button>
        </div>
      </section>
    </main>
  )
}
