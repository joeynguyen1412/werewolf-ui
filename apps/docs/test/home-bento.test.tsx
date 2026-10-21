// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { InsideBento } from "@/components/home/inside-bento"
import { TokensModeDemo } from "@/components/home/tokens-mode-demo"
import { tokenNames } from "@/lib/docs"
import { homeCopy } from "@/lib/docs/home"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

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

  test("the MCP cell starts with the real command", () => {
    const cell = html.match(/<li[^>]*data-cell="mcp"[^>]*>([\s\S]*?)<\/li>/)![1]
    expect(cell).toContain("npx werewolf-ui mcp")
    expect(cell.indexOf("npx werewolf-ui mcp")).toBeLessThan(cell.indexOf("get_component"))
  })

  test("demo controls carry their own names, not card titles", () => {
    expect(html).toContain(">Save<")
    expect(html).toContain('aria-label="Remember me"')
    expect(html).toContain("Email notifications")
    expect(html).toContain('aria-label="Sample language"')
    expect(html).toContain('aria-label="Sample mode"')
  })

  test("decorative glyphs are hidden from screen readers", () => {
    for (const glyph of ["$ ", "- ", "→ ", "← "]) {
      expect(html).toContain(`<span aria-hidden="true">${glyph}</span>`)
    }
  })

  test("the Vietnamese page starts the language demo in Vietnamese", () => {
    const vi = renderToStaticMarkup(<InsideBento lang="vi" copy={homeCopy("vi").inside} tokenNames={tokenNames()} />)
    expect(vi).toContain("Docs song ngữ")
    expect(vi).toContain('<p lang="vi" aria-live="polite"')
    expect(vi).toContain('aria-label="Ngôn ngữ mẫu"')
    expect(vi).toContain(">Lưu<")
  })
})

describe("tokens mode demo", () => {
  test("switching to Light re-themes only the demo wrapper", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    const before = document.documentElement.getAttribute("data-theme")
    await act(async () => root.render(<TokensModeDemo copy={homeCopy("en").inside} />))
    const wrapper = container.querySelector<HTMLElement>('[data-slot="tokens-sample"]')!
    expect(wrapper.getAttribute("data-theme")).toBe("dark")
    expect(wrapper.textContent).toContain("color-background-raised")
    const light = [...container.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "Light")!
    await act(async () => light.click())
    expect(wrapper.getAttribute("data-theme")).toBe("light")
    expect(document.documentElement.getAttribute("data-theme")).toBe(before)
    await act(async () => root.unmount())
  })
})
