import type { Metadata } from "next"

import { JsonLd } from "@/components/json-ld"
import { format, getDictionary } from "@/lib/dictionaries"
import { componentBlurb } from "@/lib/dictionaries/localize-spec"
import type { Lang } from "@/lib/i18n"
import { components } from "@/lib/nav"
import { breadcrumbList, componentBreadcrumbs } from "@/lib/json-ld"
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

// The components index: every group's cards, straight on the canvas beside the sidebar (layout.tsx).
export default async function ComponentsIndexPage({ params }: Props) {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return (
    <>
      <JsonLd data={breadcrumbList(lang, componentBreadcrumbs(lang, "/components", dict.header.components))} />
      <main>
      <ComponentCards
        lang={lang}
        descriptions={Object.fromEntries(components.map((c) => [c.name, componentBlurb(c.name, lang, c.description)]))}
        intro={format(dict.index.intro, { count: components.length })}
      />
    </main>
    </>
  )
}
