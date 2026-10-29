import { format, getDictionary } from "@/lib/dictionaries"
import { componentBlurb } from "@/lib/dictionaries/localize-spec"
import type { Lang } from "@/lib/i18n"
import { components } from "@/lib/nav"

import { ComponentCards } from "./component-cards"

// The list lives in the layout, so it stays on the page while a component opens over it as a modal card and closes
// back into it (Joey, 2026-10-29): the list keeps its place, and the card has its own card on screen to shrink into.
export default async function ComponentsLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return (
    <>
      <main>
        <ComponentCards
          lang={lang}
          descriptions={Object.fromEntries(components.map((c) => [c.name, componentBlurb(c.name, lang, c.description)]))}
          intro={format(dict.index.intro, { count: components.length })}
        />
      </main>
      {children}
    </>
  )
}
