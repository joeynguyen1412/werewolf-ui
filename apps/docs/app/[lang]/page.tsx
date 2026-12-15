import type { Metadata } from "next"

import { HomePage } from "@/components/home-page"
import { JsonLd } from "@/components/json-ld"
import { blogPosts } from "@/lib/blog"
import { getDictionary } from "@/lib/dictionaries"
import { tokenNames } from "@/lib/docs"
import { h1Text, homeCopy } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"
import { homeJsonLd } from "@/lib/json-ld"
import { pageMetadata } from "@/lib/seo"
import { proZoneEnabled } from "@/lib/site-zone"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  const { titles } = getDictionary(lang)
  return pageMetadata({
    lang,
    path: "/",
    title: titles.home,
    description: titles.homeDescription,
    ogTitle: h1Text(homeCopy(lang)),
  })
}

/** How many of the latest posts the homepage lists. */
const HOME_POSTS = 3

export default async function Home({ params }: Props) {
  const lang = (await params).lang as Lang
  return (
    <>
      <JsonLd data={homeJsonLd(lang)} />
      <HomePage lang={lang} tokenNames={tokenNames()} proZone={proZoneEnabled()} posts={blogPosts(lang).slice(0, HOME_POSTS)} />
    </>
  )
}
