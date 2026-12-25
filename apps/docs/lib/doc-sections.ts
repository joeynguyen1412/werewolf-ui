// The sections a component page renders, in order. ComponentDoc renders exactly these and OnThisPage lists them,
// so the outline can't drift from the page.
import { exampleId, variantId } from "@/lib/heading-ids"
import type { ComponentSpec } from "@/lib/spec"
import { hasNative } from "@/lib/native-page"
import { hasPreview, visualEnums } from "@/lib/previews"

export const SECTION_TITLES = {
  preview: "Preview",
  usage: "Usage",
  support: "Platform support",
  variants: "Variants",
  examples: "Examples",
  guidelines: "Do and don't",
  props: "Props",
  anatomy: "Anatomy",
  a11y: "Accessibility",
  install: "Install",
} as const

export type SectionId = keyof typeof SECTION_TITLES
export type DocSection = { id: SectionId; title: string; children?: { id: string; title: string }[] }

/** Only the sections the page renders, in page order, with variant and example anchors nested. */
export function sectionsFor(spec: ComponentSpec, titles: Record<SectionId, string> = SECTION_TITLES): DocSection[] {
  const enums = visualEnums(spec)
  const rules = (spec.guidelines?.do?.length ?? 0) + (spec.guidelines?.dont?.length ?? 0)
  const api = Object.keys(spec.props).length + Object.keys(spec.slots ?? {}).length
  const shown: Record<SectionId, boolean> = {
    preview: hasPreview(spec.name),
    usage: true,
    support: hasNative(spec),
    variants: enums.length > 0,
    examples: spec.examples.length > 0,
    guidelines: rules > 0,
    props: api > 0,
    anatomy: Object.keys(spec.anatomy).length > 0,
    a11y: true,
    install: true,
  }
  const children: Partial<Record<SectionId, DocSection["children"]>> = {
    variants: enums.map(([name]) => ({ id: variantId(name), title: name })),
    examples: spec.examples.map((e) => ({ id: exampleId(e.anchor ?? e.title), title: e.title })),
  }
  return (Object.keys(SECTION_TITLES) as SectionId[])
    .filter((id) => shown[id])
    .map((id) => ({ id, title: titles[id], ...(children[id] ? { children: children[id] } : {}) }))
}
