import type { Metadata } from "next"

import { LegalPage } from "@/components/legal-page"
import { getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { legalContent } from "@/lib/legal"
import { pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  return pageMetadata({ lang, path: "/terms", title: getDictionary(lang).titles.terms })
}

export default async function TermsPage({ params }: Props) {
  const lang = (await params).lang as Lang
  return <LegalPage {...legalContent("terms", lang)} lang={lang} />
}
