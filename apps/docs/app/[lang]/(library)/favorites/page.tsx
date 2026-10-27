import type { Metadata } from "next"

import { FavoritesList } from "@/components/library/favorites-list"
import { getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  // A list kept in one browser: nothing on it for a search engine.
  return {
    ...pageMetadata({ lang, path: "/favorites", title: `${dict.library.favorites} · ${dict.titles.suffix}`, description: dict.library.favoritesIntro }),
    robots: { index: false, follow: true },
  }
}

export default async function FavoritesPage({ params }: Props) {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return (
    <main data-canvas="" className="flex flex-1 flex-col bg-background-page md:mx-sm md:mb-sm md:rounded-page md:border md:border-border">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-2xl px-md py-2xl md:px-xl">
        <header className="flex max-w-[720px] flex-col gap-sm">
          <h1 className="font-display text-heading-1">{dict.library.favorites}</h1>
          <p className="text-text-secondary">{dict.library.favoritesIntro}</p>
        </header>
        <FavoritesList lang={lang} />
      </div>
    </main>
  )
}
