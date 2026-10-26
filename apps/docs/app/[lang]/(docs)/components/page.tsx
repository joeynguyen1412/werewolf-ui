import type { Metadata } from "next"

import { format, getDictionary } from "@/lib/dictionaries"
import { componentBlurb } from "@/lib/dictionaries/localize-spec"
import type { Lang } from "@/lib/i18n"
import { components } from "@/lib/nav"
import { pageMetadata } from "@/lib/seo"

import { ComponentCards } from "./component-cards"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return pageMetadata({
    lang,
    path: "/components",
    title: `${dict.header.components} · ${dict.titles.suffix}`,
    description: format(dict.index.intro, { count: components.length }),
  })
}

export default async function ComponentsIndexPage({ params }: Props) {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-2xl px-md py-2xl md:px-xl">
      <header className="flex max-w-[720px] flex-col gap-sm">
        <h1 className="font-display text-heading-1">{dict.header.components}</h1>
        <p className="text-text-secondary">{format(dict.index.intro, { count: components.length })}</p>
      </header>
      <ComponentCards
        lang={lang}
        descriptions={Object.fromEntries(components.map((c) => [c.name, componentBlurb(c.name, lang, c.description)]))}
      />
    </main>
  )
}
