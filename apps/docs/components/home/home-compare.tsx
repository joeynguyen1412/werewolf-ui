"use client"

import { homeCopy } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"
import { ComparePair } from "./compare-pair"
import { DashboardBeforeScreen } from "./dashboard/before"
import { DashboardScreen } from "./dashboard/screen"

/**
 * The homepage's "Same prompt, different result" comparison on its own, as the unpinned homepage section draws it,
 * for a page that embeds it (a blog post). The caption is the section's own text, which says it is an illustration.
 */
export function HomeCompare({ lang }: { lang: Lang }) {
  const copy = homeCopy(lang)
  return (
    <figure data-slot="home-compare" className="flex flex-col gap-md">
      <ComparePair
        before={<DashboardBeforeScreen title={copy.intro.before} />}
        after={<DashboardScreen lang={lang} copy={copy.dashboard} />}
        labels={copy.intro}
      />
      <figcaption className="text-sm text-text-secondary">{copy.intro.text}</figcaption>
    </figure>
  )
}
