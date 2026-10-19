import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

import { SPECS } from "@/lib/specs"
import { usage } from "@/lib/usage"
import { repoRoot } from "./helpers/tokens"

const copyDir = path.join(repoRoot, "apps/docs/lib/dictionaries/vi-copy/specs")

type Copy = {
  card: string
  description: string
  props: Record<string, string>
  slots?: Record<string, string>
  anatomy: Record<string, string>
  guidelines?: { do?: string[]; dont?: string[] }
  a11y: { keyboard: { keys: string; action: string }[]; notes?: string[] }
  examples: { title: string; description?: string }[]
  usage: { when: string[]; whenNot: string[] }
}

const read = (name: string): Copy => JSON.parse(fs.readFileSync(path.join(copyDir, `${name}.json`), "utf8")) as Copy

const prose = (value: unknown): string[] => {
  if (typeof value === "string") return [value]
  if (Array.isArray(value)) return value.flatMap(prose)
  if (value && typeof value === "object") return Object.values(value).flatMap(prose)
  return []
}

describe("Vietnamese component copy", () => {
  test("every spec has a Vietnamese overlay with the same fields", () => {
    for (const spec of Object.values(SPECS)) {
      const vi = read(spec.name)
      expect(vi.description, spec.name).not.toBe(spec.description)
      expect(vi.card.trim().length, spec.name).toBeGreaterThan(0)
      expect(Object.keys(vi.props).sort(), spec.name).toEqual(Object.keys(spec.props).sort())
      expect(Object.keys(vi.slots ?? {}).sort(), spec.name).toEqual(Object.keys(spec.slots ?? {}).sort())
      expect(Object.keys(vi.anatomy).sort(), spec.name).toEqual(Object.keys(spec.anatomy).sort())
      expect(vi.guidelines?.do?.length ?? 0, spec.name).toBe(spec.guidelines?.do?.length ?? 0)
      expect(vi.guidelines?.dont?.length ?? 0, spec.name).toBe(spec.guidelines?.dont?.length ?? 0)
      expect(vi.a11y.keyboard.map((entry) => entry.keys), spec.name).toEqual(spec.a11y.keyboard.map((entry) => entry.keys))
      expect(vi.a11y.notes?.length ?? 0, spec.name).toBe(spec.a11y.notes?.length ?? 0)
      expect(vi.examples.length, spec.name).toBe(spec.examples.length)
      spec.examples.forEach((example, index) => {
        expect(Boolean(vi.examples[index].description), `${spec.name} example ${index}`).toBe(Boolean(example.description))
      })
      expect(vi.usage.when.length, spec.name).toBe(usage[spec.name].when.length)
      expect(vi.usage.whenNot.length, spec.name).toBe(usage[spec.name].whenNot.length)
      const keepTicks = (english: string, vietnamese: string, at: string) => {
        for (const tick of english.match(/`[^`]*`/g) ?? []) expect(vietnamese, at).toContain(tick)
      }
      keepTicks(spec.description, vi.description, spec.name)
      for (const [name, prop] of Object.entries(spec.props)) keepTicks(prop.description, vi.props[name], `${spec.name} ${name}`)
      for (const [part, text] of Object.entries(spec.anatomy)) keepTicks(text, vi.anatomy[part], `${spec.name} ${part}`)
      for (const text of prose(vi)) {
        expect(text, spec.name).not.toContain("\u2014")
        expect(text.trim(), spec.name).not.toBe("")
      }
    }
  })
})
