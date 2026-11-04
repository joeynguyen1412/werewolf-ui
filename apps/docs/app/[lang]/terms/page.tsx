import type { Metadata } from "next"

import { LegalPage } from "@/components/legal-page"
import { getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { pageMetadata } from "@/lib/seo"
import { LICENSE_URL } from "@/lib/site-links"
import { proHref } from "@/lib/site-zone"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  return pageMetadata({ lang, path: "/terms", title: getDictionary(lang).titles.terms })
}

export default async function TermsPage({ params }: Props) {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return (
    <LegalPage
      lang={lang}
      title={dict.legal.termsTitle}
      paragraphs={dict.legal.termsBody}
      links={[
        { href: LICENSE_URL, label: dict.footer.license, external: true },
        { href: proHref(lang, "/pricing"), label: dict.footer.proTerms, external: true },
      ]}
    />
  )
}
