import type { Metadata } from "next"

import { LegalPage } from "@/components/legal-page"
import { getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { LEGAL_PATHS, legalContent } from "@/lib/legal"
import { pageMetadata } from "@/lib/seo"

// The public URL is /pro/license (and /vi/pro/license). This folder is named license, not pro, because the Pro guard
// reserves path segments named pro for the private Pro repository. next.config.mjs rewrites the public URL here before
// the /pro zone rewrite can forward it, and proxy.ts sends /license and /vi/license on to the public URL.
type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  const { titles } = getDictionary(lang)
  return pageMetadata({
    lang,
    path: LEGAL_PATHS.license,
    title: titles.license,
    description: titles.licenseDescription,
  })
}

export default async function LicensePage({ params }: Props) {
  const lang = (await params).lang as Lang
  return <LegalPage {...legalContent("license", lang)} lang={lang} />
}
