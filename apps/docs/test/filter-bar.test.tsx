// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/filter-bar.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { FilterBar, FilterBarSearch } from "@/registry/werewolf/ui/filter-bar"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const filterBarSpec = spec as ComponentSpec
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}

describe("FilterBar", () => {
  test("is a named search landmark with a named search field", () => {
    const out = dom(
      <FilterBar label="Filter orders">
        <FilterBarSearch label="Search orders" placeholder="Search" />
      </FilterBar>
    )
    const root = out.querySelector('[role="search"]')!
    expect(root.getAttribute("aria-label")).toBe("Filter orders")
    const input = out.querySelector("input")!
    expect(input.type).toBe("search")
    expect(input.getAttribute("aria-label")).toBe("Search orders")
    expect(out.querySelector('[data-slot="input-icon"]')?.getAttribute("aria-hidden")).toBe("true")
  })

  test("the search field takes the bar's size", () => {
    const out = dom(
      <FilterBar label="Filter" size="sm">
        <FilterBarSearch label="Search" />
      </FilterBar>
    )
    expect(out.querySelector("input")?.getAttribute("data-size")).toBe("sm")
  })

  test("the clear button shows only with a set filter and a handler, and calls it", async () => {
    expect(dom(<FilterBar label="F" activeCount={0} onClear={() => {}} />).querySelector("button")).toBeNull()
    expect(dom(<FilterBar label="F" activeCount={2} />).querySelector("button")).toBeNull()
    let cleared = 0
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(<FilterBar label="F" activeCount={2} onClear={() => (cleared += 1)} clearLabel="Xóa bộ lọc" />))
    const button = container.querySelector("button")!
    expect(button.textContent).toBe("Xóa bộ lọc")
    await act(async () => button.click())
    expect(cleared).toBe(1)
    await act(async () => root.unmount())
    container.remove()
  })

  test("the result text is a polite status", () => {
    const out = dom(<FilterBar label="F" resultText="24 orders" />)
    const result = out.querySelector('[data-slot="filter-bar-result"]')!
    expect(result.getAttribute("role")).toBe("status")
    expect(result.textContent).toBe("24 orders")
    expect(dom(<FilterBar label="F" />).querySelector('[role="status"]')).toBeNull()
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const out = dom(<FilterBar label="F" activeCount={1} onClear={() => {}} resultText="3 results" />)
    const slots: Record<string, string> = { root: "filter-bar", clear: "filter-bar-clear", result: "filter-bar-result" }
    for (const binding of bindingsFor(filterBarSpec, {})) {
      const element = out.querySelector(`[data-slot="${slots[binding.part]}"]`)
      expect(element?.classList.contains(binding.className), `${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('role="search"')
      expect(out).not.toContain("undefined")
    })
  }

  test("the preview prints a working clear handler and a numeric count", () => {
    const defaults = defaultValues(controlsFor(filterBarSpec))
    const code = previewCode(previewTree(filterBarSpec, defaults))
    expect(code).toContain("activeCount={1}")
    expect(code).toContain("onClear={clearFilters}")
    expect(code).toContain("const clearFilters = () =>")
    const none = previewCode(previewTree(filterBarSpec, { ...defaults, activeCount: "0" }))
    expect(none).not.toContain("onClear")
    const vi = previewCode(previewTree(filterBarSpec, defaults, "vi"), "vi")
    expect(vi).toContain('clearLabel="Xóa bộ lọc"')
  })
})
