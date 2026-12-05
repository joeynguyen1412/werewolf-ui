// @vitest-environment jsdom
import type { ReactElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/data-trend.spec.json"
import { scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, inactiveControls, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { DataTrend } from "@/registry/werewolf/ui/data-trend"

const render = (node: ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const directions = ["up", "down", "flat"] as const
const expectedTones = { up: "positive", down: "negative", flat: "neutral" }
const sizes = ["sm", "md", "lg"] as const
const dataTrendSpec: ComponentSpec = spec as ComponentSpec

describe("DataTrend", () => {
  test("reads label, value, direction, change and comparison in order", () => {
    const dom = render(<DataTrend label="Revenue" value="$24,800" trend="up" change="12.5%" comparison="vs. previous month" />)
    expect(dom.textContent).toBe("Revenue$24,800Increased by 12.5%vs. previous month")
    const root = dom.querySelector('[data-slot="data-trend"]')
    expect(root?.tagName).toBe("DIV")
    expect(root?.getAttribute("data-size")).toBe("md")
    expect(root?.getAttribute("data-tone")).toBe("positive")
    expect(dom.querySelector("[role], [aria-live], button, a, [tabindex]")).toBeNull()
  })

  for (const trend of directions) {
    test(`${trend} automatically selects its tone, icon and accessible direction`, () => {
      const dom = render(<DataTrend label="Revenue" value="$80" trend={trend} change="8.2%" />)
      const expectedTone = expectedTones[trend]
      const root = dom.querySelector('[data-slot="data-trend"]')
      expect(root?.getAttribute("data-trend")).toBe(trend)
      expect(root?.getAttribute("data-tone")).toBe(expectedTone)
      const row = dom.querySelector('[data-slot="data-trend-change"]')
      const color = { up: "text-text-success", down: "text-text-danger", flat: "text-text-secondary" }[trend]
      expect(row?.classList.contains(color)).toBe(true)
      expect(row?.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
      expect(row?.querySelector("svg")?.getAttribute("width")).toBe("16")
      const icon = { up: "arrow-up", down: "arrow-down", flat: "minus" }[trend]
      expect(row?.querySelector("svg")?.classList.contains(`tabler-icon-${icon}`)).toBe(true)
      expect(row?.textContent).toContain({ up: "Increased by", down: "Decreased by", flat: "No change" }[trend])
    })
  }

  test("does not expose a tone override", () => {
    // @ts-expect-error tone is derived from trend, not a caller choice
    const invalid = <DataTrend label="Revenue" value="100" trend="up" change="5%" tone="negative" />
    expect(invalid).toBeTruthy()
    expect(dataTrendSpec.props).not.toHaveProperty("tone")
    expect(dataTrendSpec.props).not.toHaveProperty("toneLabels")
    expect(controlsFor(dataTrendSpec).map(control => control.name)).not.toContain("tone")
  })

  test("localizes direction text and hides both decorative icons", () => {
    const dom = render(<DataTrend label="Doanh thu" value="80.000 ₫" trend="down" change="8,2%"
      trendLabels={{ down: "Giảm" }}
      leadingIcon={<svg data-testid="metric-icon" width="16" height="16" />} />)
    expect(dom.textContent).toContain("Giảm 8,2%")
    expect(dom.querySelector('[data-slot="data-trend-icon"]')?.getAttribute("aria-hidden")).toBe("true")
    expect(dom.querySelector('[data-slot="data-trend-direction"]')?.getAttribute("aria-hidden")).toBe("true")
    expect(dom.querySelectorAll("svg")).toHaveLength(2)
  })

  test("flat says no change and does not claim an increase", () => {
    const dom = render(<DataTrend label="Users" value={1200} trend="flat" change="0%" />)
    expect(dom.textContent).toBe("Users1200No change 0%")
    expect(dom.querySelector('[data-slot="data-trend-icon"]')).toBeNull()
    expect(dom.querySelector('[data-slot="data-trend-comparison"]')).toBeNull()
  })

  test("preserves native attributes and merges root classes", () => {
    const dom = render(<DataTrend label="Revenue" value="24k" trend="up" change="2%" id="revenue"
      role="status" aria-live="polite" dir="rtl" className="gap-lg" />)
    const root = dom.querySelector("#revenue")
    expect(root?.getAttribute("role")).toBe("status")
    expect(root?.getAttribute("aria-live")).toBe("polite")
    expect(root?.getAttribute("dir")).toBe("rtl")
    expect(root?.classList.contains("gap-lg")).toBe(true)
    expect(root?.classList.contains("gap-xs")).toBe(false)
  })

  for (const [size, roleClass] of [["sm", "text-heading-2"], ["md", "text-heading-1"], ["lg", "text-display"]] as const) {
    test(`${size} uses the grouped heading role without turning values into headings`, () => {
      const dom = render(<DataTrend label="Revenue" value="$24,800,000,000" trend="up" change="12.5%" size={size} />)
      const value = dom.querySelector('[data-slot="data-trend-value"]')
      expect(value?.classList.contains(roleClass)).toBe(true)
      expect(value?.classList.contains("tabular-nums")).toBe(true)
      expect(value?.classList.contains("wrap-anywhere")).toBe(true)
      expect(dom.querySelector("h1,h2,h3")).toBeNull()
    })
  }
})

describe("DataTrend documentation contract", () => {
  const slots = {
    root: "data-trend", label: "data-trend-label", icon: "data-trend-icon", value: "data-trend-value",
    content: "data-trend-change", glyph: "data-trend-direction", description: "data-trend-comparison",
  }

  for (const size of sizes) for (const trend of directions) {
    test(`${size}/${trend} applies the bound tokens to each part`, () => {
      const dom = render(<DataTrend label="Revenue" value="$24,800" trend={trend} size={size}
        change="12.5%" comparison="vs. previous month" leadingIcon={<svg />} />)
      for (const binding of bindingsFor(dataTrendSpec, { size, trend })) {
        const slot = slots[binding.part as keyof typeof slots]
        expect(dom.querySelector(`[data-slot="${slot}"]`)?.classList.contains(binding.className),
          `${binding.part}.${binding.property} = ${binding.token}`).toBe(true)
      }
    })
  }

  for (const example of spec.examples) {
    test(`renders the ${example.title} example with the actual docs renderer`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      expect(out).toContain('data-slot="data-trend"')
      expect(out).not.toContain("undefined")
    })
  }

  test("playground controls render and copy every supported selection", () => {
    const defaults = defaultValues(controlsFor(dataTrendSpec))
    expect(defaults.label).toBe("Revenue")
    expect(controlsFor(dataTrendSpec).map(control => control.name)).not.toContain("tone")
    for (const size of sizes) for (const trend of directions) {
      const tree = previewTree(dataTrendSpec, { ...defaults, size, trend, icon: true })
      const code = previewCode(tree)
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(code.slice(code.indexOf("<"))), { components: scopeComponents })}</>)
      expect(code).toContain("import { DataTrend }")
      expect(code).toContain("IconChartLine")
      expect(code).not.toMatch(/\btone=/)
      expect(out).toContain(`data-tone="${expectedTones[trend]}"`)
      expect(out).toContain(`data-trend="${trend}"`)
      expect(out).toContain(`data-size="${size}"`)
      if (trend === "flat") expect(out).toContain("0%")
    }
    expect(inactiveControls("data-trend", { trend: "flat" }).has("change")).toBe(true)
  })

  test("independent metrics derive tone from their own direction", () => {
    const dom = render(<><DataTrend label="Revenue" value="100" trend="up" change="5" />
      <DataTrend label="Users" value="80" trend="down" change="2" /></>)
    const blocks = [...dom.querySelectorAll('[data-slot="data-trend"]')]
    expect(blocks.map(block => [block.getAttribute("data-trend"), block.getAttribute("data-tone")]))
      .toEqual([["up", "positive"], ["down", "negative"]])
  })
})
