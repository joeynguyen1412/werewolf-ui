import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { DocView } from "@/components/doc-view"
import { getDictionary } from "@/lib/dictionaries"
import { DOC_SLUGS, isDocSlug, loadDoc, tokenNames } from "@/lib/docs"
import type { Lang } from "@/lib/i18n"
import { pageMetadata } from "@/lib/seo"

export const dynamicParams = false
export const generateStaticParams = () => DOC_SLUGS.map((slug) => ({ slug }))

type Props = { params: Promise<{ lang: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params
  if (!isDocSlug(slug)) return { title: "Not found" }
  const doc = loadDoc(slug, lang as Lang)
  return pageMetadata({
    lang: lang as Lang,
    path: doc.path,
    title: `${doc.title} · ${getDictionary(lang as Lang).titles.suffix}`,
    description: doc.description,
  })
}

export default async function DocPage({ params }: Props) {
  const { lang, slug } = await params
  if (!isDocSlug(slug)) notFound()
  return <DocView doc={loadDoc(slug, lang as Lang)} lang={lang as Lang} tokenNames={tokenNames()} />
}
