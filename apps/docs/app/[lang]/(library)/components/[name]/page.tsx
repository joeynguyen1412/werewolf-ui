import * as React from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CopyPageButton } from "@/components/copy-page-button"
import { PrefsRow } from "@/components/prefs-row"
import { DetailFrame } from "@/components/library/detail-frame"
import { format, getDictionary } from "@/lib/dictionaries"
import { componentBlurb, localizeSpec, usageFor } from "@/lib/dictionaries/localize-spec"
import { GROUP_ICONS, groupSlug } from "@/lib/group-icons"
import { localePath, type Lang } from "@/lib/i18n"
import { COMPONENT_GROUPS, cardSummary, componentHref, componentPath, components, componentsIn, firstSentence } from "@/lib/nav"
import { pageMetadata } from "@/lib/seo"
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
    title: `${component.title} · ${getDictionary(lang as Lang).titles.suffix}`,
    description: firstSentence(componentBlurb(name, lang as Lang, component.description)),
  })
}

export default async function ComponentPage({ params }: Props) {
  const { lang: langParam, name } = await params
  const lang = langParam as Lang
  const component = components.find((c) => c.name === name)
  const spec = SPECS[name]
  if (!component || !spec) notFound()
  const dict = getDictionary(lang)

  // The library's order: group by group, A to Z inside each, as the list on /components shows them.
  const ordered = COMPONENT_GROUPS.flatMap((group) => componentsIn(group))
  const index = ordered.findIndex((c) => c.name === name)
  const neighbour = (entry: (typeof ordered)[number] | undefined, template: string) =>
    entry ? { href: componentHref(entry.name, lang), title: entry.title, label: format(template, { name: entry.title }) } : null
  const groups = COMPONENT_GROUPS.map((group) => ({
    id: groupSlug(group),
    label: dict.groups[group],
    icon: React.createElement(GROUP_ICONS[group], { size: 20, "aria-hidden": true }),
    href: componentHref(componentsIn(group)[0]!.name, lang),
  }))
  const summary = cardSummary(componentBlurb(name, lang, component.description))

  return (
    <DetailFrame
      id={name}
      favorite={{ id: `component:${name}`, kind: "component", title: component.title, description: summary, path: componentPath(name) }}
      saveLabel={format(dict.library.save, { name: component.title })}
      removeLabel={format(dict.library.remove, { name: component.title })}
      closeHref={localePath(lang, "/components")}
      closeLabel={dict.library.close}
      previous={neighbour(ordered[index - 1], dict.library.previous)}
      next={neighbour(ordered[index + 1], dict.library.next)}
      groups={groups}
      group={groupSlug(component.group)}
      navLabel={dict.library.groupsNav}
      navStart={<PrefsRow lang={lang} dict={{ theme: dict.theme, accent: dict.accent, header: dict.header, site: dict.site }} />}
      actions={<CopyPageButton label={dict.nav.copyPage} copiedLabel={dict.nav.copied} size="md" />}
    >
      <ComponentDoc spec={localizeSpec(spec, lang)} lang={lang} usage={usageFor(name, lang)} />
    </DetailFrame>
  )
}
