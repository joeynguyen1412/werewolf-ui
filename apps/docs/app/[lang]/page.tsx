import type { Metadata } from "next"

import { HomePage } from "@/components/home-page"
import { getDictionary } from "@/lib/dictionaries"
import { tokenNames } from "@/lib/docs"
import { homeCopy } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"
import { pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  const { titles } = getDictionary(lang)
  return pageMetadata({ lang, path: "/", title: titles.home, description: titles.homeDescription, ogTitle: homeCopy(lang).h1 })
}

export default async function Home({ params }: Props) {
  const lang = (await params).lang as Lang
  return <HomePage lang={lang} tokenNames={tokenNames()} />
}
