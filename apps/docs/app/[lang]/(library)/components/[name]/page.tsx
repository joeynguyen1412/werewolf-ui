import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CopyPageButton } from "@/components/copy-page-button"
import { JsonLd } from "@/components/json-ld"
import { LibraryPage } from "@/components/library/library-page"
import { PagePager } from "@/components/library/page-pager"
import { format, getDictionary } from "@/lib/dictionaries"
import { componentBlurb, localizeSpec, usageFor } from "@/lib/dictionaries/localize-spec"
import type { Lang } from "@/lib/i18n"
import { componentMetaDescription } from "@/lib/component-meta"
import { COMPONENT_GROUPS, cardSummary, componentHref, componentPath, components, componentsIn, firstSentence } from "@/lib/nav"
import { breadcrumbList, componentBreadcrumbs } from "@/lib/json-ld"
import { pageMetadata } from "@/lib/seo"
import { nativeShotsFor } from "@/lib/native-shots"
import { SPECS } from "@/lib/specs"
import { ComponentDoc } from "../component-doc"

export const dynamicParams = false

export function generateStaticParams() {
  return components.map((c) => ({ name: c.name }))
}

type Props = { params: Promise<{ lang: string; name: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, name } = await params
  const component = components.find((c) => c.name === name)
  if (!component) return { title: "Not found" }
  return pageMetadata({
    lang: lang as Lang,
    path: componentPath(name),
    title: format(getDictionary(lang as Lang).titles.component, { name: component.title }),
    description: componentMetaDescription(name, lang as Lang, firstSentence(componentBlurb(name, lang as Lang, component.description))),
  })
}

// A component page is one panel beside the sidebar, like a docs page (Joey, 2026-11-03): a bar with Copy page and the
// favorite that stays under the header with the component's name, the doc, then the previous and next components in
// the sidebar's order.
export default async function ComponentPage({ params }: Props) {
  const { lang: langParam, name } = await params
  const lang = langParam as Lang
  const component = components.find((c) => c.name === name)
  const spec = SPECS[name]
  if (!component || !spec) notFound()
  const dict = getDictionary(lang)

  // The sidebar's order: group by group, A to Z inside each, as the index shows them.
  const ordered = COMPONENT_GROUPS.flatMap((group) => componentsIn(group))
  const index = ordered.findIndex((c) => c.name === name)
  const neighbour = (entry: (typeof ordered)[number] | undefined, template: string) =>
    entry ? { href: componentHref(entry.name, lang), title: entry.title, label: format(template, { name: entry.title }) } : null
  const summary = cardSummary(componentBlurb(name, lang, component.description))

  return (
    <>
      <JsonLd data={breadcrumbList(lang, componentBreadcrumbs(lang, componentPath(name), component.title))} />
      <LibraryPage
      title={component.title}
      actions={<CopyPageButton label={dict.nav.copyPage} copiedLabel={dict.nav.copied} size="md" />}
      favorite={{ id: `component:${name}`, kind: "component", title: component.title, description: summary, path: componentPath(name) }}
      saveLabel={format(dict.library.save, { name: component.title })}
      removeLabel={format(dict.library.remove, { name: component.title })}
    >
      <ComponentDoc spec={localizeSpec(spec, lang)} lang={lang} usage={usageFor(name, lang)} shots={nativeShotsFor(name)} />
      <PagePager
        previous={neighbour(ordered[index - 1], dict.library.previous)}
        next={neighbour(ordered[index + 1], dict.library.next)}
        label={dict.library.pager}
        previousWord={dict.library.previousWord}
        nextWord={dict.library.nextWord}
      />
    </LibraryPage>
    </>
  )
}
