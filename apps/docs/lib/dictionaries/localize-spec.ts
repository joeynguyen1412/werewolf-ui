// Vietnamese prose for component pages. English specs stay the source for agents and /llms.txt.
// Applied only when the page language is Vietnamese, so names, props and example code stay stable.
import fs from "node:fs"
import path from "node:path"

import type { Lang } from "@/lib/i18n"
import type { ComponentSpec } from "@/lib/spec"
import { usage, type Usage } from "@/lib/usage"

type ViSpecCopy = {
  card: string
  description: string
  props: Record<string, string>
  slots?: Record<string, string>
  anatomy: Record<string, string>
  guidelines?: { do?: string[]; dont?: string[] }
  a11y: { keyboard: { keys: string; action: string }[]; notes?: string[] }
  examples: { title: string; description?: string }[]
  usage: Usage
}

const cache = new Map<string, ViSpecCopy>()

function copyFile(name: string): string {
  const rel = path.join("lib", "dictionaries", "vi-copy", "specs", `${name}.json`)
  const candidates = [path.join(process.cwd(), rel), path.join(process.cwd(), "apps", "docs", rel)]
  const file = candidates.find((candidate) => fs.existsSync(candidate))
  if (!file) throw new Error(`missing Vietnamese spec copy for ${name}`)
  return file
}

export function viSpec(name: string): ViSpecCopy {
  const hit = cache.get(name)
  if (hit) return hit
  const copy = JSON.parse(fs.readFileSync(copyFile(name), "utf8")) as ViSpecCopy
  cache.set(name, copy)
  return copy
}

function lines(label: string, english: string[] | undefined, vietnamese: string[] | undefined): string[] {
  const expected = english ?? []
  const next = vietnamese ?? []
  if (next.length !== expected.length) throw new Error(`${label}: expected ${expected.length} Vietnamese lines, got ${next.length}`)
  if (next.some((line) => !line.trim())) throw new Error(`${label}: empty Vietnamese line`)
  return next
}

/** The spec with Vietnamese prose. Prop names, defaults, example code and keyboard keys stay English. */
export function localizeSpec(spec: ComponentSpec, lang: Lang): ComponentSpec {
  if (lang !== "vi") return spec
  const vi = viSpec(spec.name)
  if (!vi.description?.trim()) throw new Error(`${spec.name} description is not translated`)
  const props = Object.fromEntries(
    Object.entries(spec.props).map(([name, prop]) => {
      const description = vi.props?.[name]
      if (!description?.trim()) throw new Error(`${spec.name} prop ${name} has no Vietnamese description`)
      return [name, { ...prop, description }]
    })
  )
  const slots = spec.slots && Object.fromEntries(
    Object.entries(spec.slots).map(([name, slot]) => {
      const description = vi.slots?.[name]
      if (!description?.trim()) throw new Error(`${spec.name} slot ${name} has no Vietnamese description`)
      return [name, { ...slot, description }]
    })
  )
  const anatomy = Object.fromEntries(
    Object.entries(spec.anatomy).map(([part]) => {
      const description = vi.anatomy?.[part]
      if (!description?.trim()) throw new Error(`${spec.name} anatomy ${part} has no Vietnamese description`)
      return [part, description]
    })
  )
  if ((vi.examples?.length ?? 0) !== spec.examples.length) {
    throw new Error(`${spec.name} examples: expected ${spec.examples.length}, got ${vi.examples?.length ?? 0}`)
  }
  return {
    ...spec,
    description: vi.description,
    props,
    slots,
    anatomy,
    guidelines: spec.guidelines && {
      do: lines(`${spec.name} guidelines.do`, spec.guidelines.do, vi.guidelines?.do),
      dont: lines(`${spec.name} guidelines.dont`, spec.guidelines.dont, vi.guidelines?.dont),
    },
    a11y: {
      ...spec.a11y,
      keyboard: spec.a11y.keyboard.map((entry, index) => {
        const next = vi.a11y?.keyboard?.[index]
        if (!next || next.keys !== entry.keys) throw new Error(`${spec.name} keyboard ${index} keys mismatch`)
        if (!next.action.trim()) throw new Error(`${spec.name} keyboard ${index} action is empty`)
        return { keys: entry.keys, action: next.action }
      }),
      notes: lines(`${spec.name} a11y.notes`, spec.a11y.notes, vi.a11y?.notes),
    },
    examples: spec.examples.map((example, index) => {
      const next = vi.examples[index]
      if (!next?.title?.trim()) throw new Error(`${spec.name} example ${index} title is missing`)
      if (Boolean(example.description) !== Boolean(next.description)) {
        throw new Error(`${spec.name} example ${index} description presence mismatch`)
      }
      return { ...example, title: next.title, description: next.description, anchor: example.title }
    }),
  }
}

export function usageFor(name: string, lang: Lang): Usage {
  const english = usage[name] ?? { when: [], whenNot: [] }
  if (lang !== "vi") return english
  const next = viSpec(name).usage
  return {
    when: lines(`${name} usage.when`, english.when, next?.when),
    whenNot: lines(`${name} usage.whenNot`, english.whenNot, next?.whenNot),
  }
}

/** Registry card blurb. English cards keep the registry description. */
export function componentBlurb(name: string, lang: Lang, english: string): string {
  if (lang !== "vi") return english
  const card = viSpec(name).card
  if (!card?.trim()) throw new Error(`${name} card is not translated`)
  return card
}
