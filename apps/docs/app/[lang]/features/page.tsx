import type { Metadata } from "next"

import { ComingSoon } from "@/components/coming-soon"
import { getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  return pageMetadata({ lang, path: "/features", title: getDictionary(lang).titles.features })
}

export default async function FeaturesPage({ params }: Props) {
  const lang = (await params).lang as Lang
  const { comingSoon } = getDictionary(lang)
  const page = comingSoon.features
  return (
    <ComingSoon
      lang={lang}
      badge={comingSoon.badge}
      title={page.title}
      link={comingSoon.browseComponents}
      linkPath="/components"
    >
      <p className="text-text-secondary">{page.intro}</p>
      <ul className="list-disc ps-lg text-text-primary">
        {page.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p className="text-text-secondary">{page.closing}</p>
    </ComingSoon>
  )
}
