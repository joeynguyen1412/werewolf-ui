import type { Metadata } from "next"

import { getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  const { titles } = getDictionary(lang)
  return pageMetadata({ lang, path: "/", title: titles.home, description: titles.homeDescription })
}

// The home page copy and sections arrive in the next PR; the shell needs a page at the root.
export default async function HomePage({ params }: Props) {
  const lang = (await params).lang as Lang
  return (
    <main className="mx-auto max-w-[720px] px-md py-3xl md:px-xl">
      <h1 className="text-heading-1">{getDictionary(lang).titles.home}</h1>
    </main>
  )
}
