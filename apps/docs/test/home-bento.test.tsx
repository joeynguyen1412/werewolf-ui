import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { InsideBento } from "@/components/home/inside-bento"
import { tokenNames } from "@/lib/docs"
import { homeCopy } from "@/lib/docs/home"

describe("what's in the box", () => {
  const html = renderToStaticMarkup(<InsideBento lang="en" copy={homeCopy("en").inside} tokenNames={tokenNames()} />)

  test("six cells in plan order, each a spotlight that tracks the pointer", () => {
    const titles = [...html.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)].map((m) => m[1])
    expect(titles).toEqual(["Tokens", "Components", "CLI", "Agent rules", "MCP", "Bilingual docs"])
    expect(html.match(/data-spotlight=""/g)).toHaveLength(6)
    expect(html.match(/data-track-spotlight=""/g)).toHaveLength(6)
  })

  test("two wide cells", () => {
    expect(html.match(/md:col-span-2/g)).toHaveLength(1)
    expect(html.match(/md:col-span-3/g)).toHaveLength(1)
  })

  test("the demos are real: token names, the init command, the MCP call", () => {
    expect(html).toContain("color-accent")
    expect(html).toContain("npx werewolf-ui@latest init")
    expect(html).toContain("get_component(&quot;button&quot;)")
    expect(html).toContain('data-slot="switch"')
  })
})
