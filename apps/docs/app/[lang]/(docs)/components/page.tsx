import type { Metadata } from "next"
import Link from "next/link"

import { format, getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { COMPONENT_GROUPS, componentHref, components, componentsIn, firstSentence } from "@/lib/nav"
import { pageMetadata } from "@/lib/seo"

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
        <h1 className="text-heading-1">{dict.header.components}</h1>
        <p className="text-text-secondary">{format(dict.index.intro, { count: components.length })}</p>
      </header>
      {COMPONENT_GROUPS.map((group) => (
        <section key={group} aria-labelledby={`group-${group}`} className="flex flex-col gap-md">
          <h2 id={`group-${group}`} className="text-heading-3">
            {dict.groups[group]}
          </h2>
          <ul className="grid gap-md sm:grid-cols-2 lg:grid-cols-3">
            {componentsIn(group).map((c) => (
              <li key={c.name}>
                <Link
                  href={componentHref(c.name, lang)}
                  className="flex h-full flex-col gap-xs rounded-container border border-border bg-background-surface p-lg outline-hidden hover:overlay-hover focus-visible:focus-ring"
                >
                  <span className="text-md font-medium text-text-primary">{c.title}</span>
                  <span className="text-sm text-text-secondary">{firstSentence(c.description)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
