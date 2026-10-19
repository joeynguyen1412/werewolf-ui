import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { getDictionary } from "@/lib/dictionaries"
import { componentBlurb, localizeSpec, usageFor } from "@/lib/dictionaries/localize-spec"
import type { Lang } from "@/lib/i18n"
import { componentPath, components, firstSentence } from "@/lib/nav"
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
  const { lang, name } = await params
  const component = components.find((c) => c.name === name)
  const spec = SPECS[name]
  if (!component || !spec) notFound()

  return <ComponentDoc spec={localizeSpec(spec, lang as Lang)} lang={lang as Lang} usage={usageFor(name, lang as Lang)} />
}
