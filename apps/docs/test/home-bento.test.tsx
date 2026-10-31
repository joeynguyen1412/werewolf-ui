// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { InsideBento } from "@/components/home/inside-bento"
import { TokensModeDemo } from "@/components/home/tokens-mode-demo"
import { homeCopy } from "@/lib/docs/home"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("what's in the box", () => {
  const html = renderToStaticMarkup(<InsideBento copy={homeCopy("en").inside} />)

  test("four cells in plan order, two by two, each a spotlight that tracks the pointer", () => {
    const titles = [...html.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)].map((m) => m[1])
    expect(titles).toEqual(["Tokens", "CLI", "Agent rules", "MCP"])
    expect(html).toContain('<ul class="grid gap-lg md:grid-cols-2">')
    expect(html.match(/data-spotlight=""/g)).toHaveLength(4)
    // Hidden until hover: every cell fades its spotlight layer in only on hover.
    expect(html.match(/after:opacity-0/g)).toHaveLength(4)
    expect(html.match(/hover:after:opacity-100/g)).toHaveLength(4)
    expect(html.match(/data-track-spotlight=""/g)).toHaveLength(4)
    expect(html).not.toMatch(/md:col-span-/)
  })

  test("the demos are real: token names, the init command, the MCP call", () => {
    expect(html).toContain("color-accent")
    expect(html).toContain("npx werewolf-ui@latest init")
    expect(html).toContain("get_component(&quot;button&quot;)")
    expect(html).toContain('aria-label="Sample mode"')
  })

  test("the MCP cell starts with the real command", () => {
    const cell = html.match(/<li[^>]*data-cell="mcp"[^>]*>([\s\S]*?)<\/li>/)![1]
    expect(cell).toContain("npx werewolf-ui mcp")
    expect(cell.indexOf("npx werewolf-ui mcp")).toBeLessThan(cell.indexOf("get_component"))
  })

  test("decorative glyphs are hidden from screen readers", () => {
    for (const glyph of ["$ ", "- ", "→ ", "← "]) {
      expect(html).toContain(`<span aria-hidden="true">${glyph}</span>`)
    }
  })

  test("the Vietnamese cells use the Vietnamese copy", () => {
    const vi = renderToStaticMarkup(<InsideBento copy={homeCopy("vi").inside} />)
    expect(vi).toContain("Token đã sẵn sàng")
    expect(vi).toContain('aria-label="Chế độ mẫu"')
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
