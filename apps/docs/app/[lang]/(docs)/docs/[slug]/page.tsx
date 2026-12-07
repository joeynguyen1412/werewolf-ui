import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { DocView } from "@/components/doc-view"
import { JsonLd } from "@/components/json-ld"
import { getDictionary } from "@/lib/dictionaries"
import { DOC_SLUGS, isDocSlug, loadDoc, tokenNames } from "@/lib/docs"
import type { Lang } from "@/lib/i18n"
import { breadcrumbList, docsBreadcrumbs, faqPageJsonLd } from "@/lib/json-ld"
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
  const typedLang = lang as Lang
  const doc = loadDoc(slug, typedLang)
  return (
    <>
      <JsonLd data={breadcrumbList(typedLang, docsBreadcrumbs(typedLang, doc.path, doc.title))} />
      {doc.path === "/docs/troubleshooting" ? <JsonLd data={faqPageJsonLd(typedLang)} /> : null}
      <DocView doc={doc} lang={typedLang} tokenNames={tokenNames()} />
    </>
  )
}
