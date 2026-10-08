import type { Metadata } from "next"

import { ComingSoon } from "@/components/coming-soon"
import { getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  return pageMetadata({ lang, path: "/pricing", title: getDictionary(lang).titles.pricing })
}

export default async function PricingPage({ params }: Props) {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return (
    <ComingSoon
      lang={lang}
      badge={dict.comingSoon.badge}
      title={dict.comingSoon.pricing.title}
      link={dict.header.getStarted}
      linkPath="/docs/installation"
    >
      <p className="text-text-secondary">{dict.comingSoon.pricing.body}</p>
    </ComingSoon>
  )
}
