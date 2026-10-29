import type { Metadata } from "next"

import { format, getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { components } from "@/lib/nav"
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

// The list itself is the layout's (layout.tsx): this page only names it.
export default function ComponentsIndexPage() {
  return null
}
