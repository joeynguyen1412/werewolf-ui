import type { Metadata } from "next"

import { LegalPage } from "@/components/legal-page"
import { getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  return pageMetadata({ lang, path: "/privacy", title: getDictionary(lang).titles.privacy })
}

export default async function PrivacyPage({ params }: Props) {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return (
    <LegalPage title={dict.legal.privacyTitle} updated={dict.legal.updated} sections={dict.legal.privacy} />
  )
}
