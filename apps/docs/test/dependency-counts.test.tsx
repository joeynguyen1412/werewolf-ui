// @vitest-environment jsdom
import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import registry from "../../../registry.json"
import { ComponentDoc } from "@/app/[lang]/(library)/components/component-doc"
import { dependencyCountFor } from "@/lib/dependency-counts"
import { format, getDictionary } from "@/lib/dictionaries"
import { markdownFor } from "@/lib/docs/all"
import type { Lang } from "@/lib/i18n"
import { SPECS } from "@/lib/specs"

type Item = {
  name: string
  type: string
  dependencies?: string[]
  registryDependencies?: string[]
}
const items = registry.items as Item[]
const byName = new Map(items.map((item) => [item.name, item]))
const local = (name: string) => name.replace(/^@werewolf\//, "")
const packageOf = (spec: string) => spec.replace(/(?<=.)@[^@/]*$/, "")

function expected(name: string) {
  const pulled = new Set<string>()
  const queue = [...(byName.get(name)!.registryDependencies ?? []).map(local)]
  while (queue.length) {
    const next = queue.shift()!
    if (pulled.has(next)) continue
    pulled.add(next)
    queue.push(...(byName.get(next)!.registryDependencies ?? []).map(local))
  }
  const packages = new Set(
    [name, ...pulled].flatMap((n) =>
      (byName.get(n)!.dependencies ?? []).map(packageOf),
    ),
  )
  const item = byName.get(name)!
  return {
    npm: { direct: (item.dependencies ?? []).length, total: packages.size },
    registry: {
      direct: (item.registryDependencies ?? []).length,
      total: pulled.size,
    },
  }
}

const components = items.filter((item) => item.type === "registry:ui")

describe("dependency counts", () => {
  test.each(components.map((c) => c.name))(
    "%s matches the registry closure",
    (name) => {
      expect(dependencyCountFor(name)).toEqual(expected(name))
    },
  )

  test("button pulls utils and tokens from the registry", () => {
    expect(dependencyCountFor("button").registry).toEqual({
      direct: 2,
      total: 2,
    })
  })

  test("throws on a name that is not in the registry", () => {
    expect(() => dependencyCountFor("missing-component")).toThrow(
      /Unknown registry item/,
    )
  })
})

test.each(Object.keys(SPECS))("%s page no longer shows dependency badges (the counts stay in Markdown, llms.txt and MCP)", (name) => {
  expect(renderToStaticMarkup(<ComponentDoc spec={SPECS[name]} lang="en" />)).not.toContain('data-slot="dependency-badges"')
})

describe.each(["en", "vi"] as Lang[])("dependency line in component Markdown (%s)", (lang) => {
  const t = getDictionary(lang).componentDoc.dependencies

  test.each(Object.keys(SPECS))("%s.md states its counts before the first section", (name) => {
    const md = markdownFor(`/components/${name}`, lang)!
    const count = expected(name)
    const line = `**${t.label}:** ${format(t.npm, count.npm)}; ${format(t.registry, count.registry)}.`
    expect(md).toContain(`\n\n${line}\n\n`)
    expect(md.indexOf(line)).toBeLessThan(md.indexOf("\n## "))
  })
})
