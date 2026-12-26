// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterAll, describe, expect, test } from "vitest"

import { ComponentDoc } from "@/app/[lang]/(library)/components/component-doc"
import { resetFrameworkChoice, setFramework, type FrameworkId } from "@/lib/frameworks"
import { SCENARIO_COVERAGE } from "@/lib/interaction-scenarios"
import { SPECS } from "@/lib/specs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const specs = Object.values(SPECS)
const covered = SCENARIO_COVERAGE.map((row) => specs.find((spec) => spec.title === row.component)!)
const line = (html: string) => new DOMParser().parseFromString(html, "text/html").querySelector('[data-slot="tested"]')

describe("the tested line on a component page", () => {
  afterAll(() => {
    setFramework("react")
    resetFrameworkChoice()
  })

  test("is on the three covered pages and no other", () => {
    expect(covered.every(Boolean)).toBe(true)
    const shown = specs.filter((spec) => line(renderToStaticMarkup(<ComponentDoc spec={spec} />)))
    expect(shown.map((spec) => spec.title).sort()).toEqual(SCENARIO_COVERAGE.map((row) => row.component).sort())
  })

  test.each(SCENARIO_COVERAGE)("$component prints its count and links to the page, in both languages", (row) => {
    const spec = specs.find((entry) => entry.title === row.component)!
    const en = line(renderToStaticMarkup(<ComponentDoc spec={spec} />))!
    expect(en.textContent).toBe(`Tested with ${row.web} shared interaction scenarios`)
    expect(en.querySelector("a")!.getAttribute("href")).toBe("/docs/interaction-testing")
    const vi = line(renderToStaticMarkup(<ComponentDoc spec={spec} lang="vi" />))!
    expect(vi.textContent).toBe(`Được kiểm thử bằng ${row.web} kịch bản tương tác dùng chung`)
    expect(vi.querySelector("a")!.getAttribute("href")).toBe("/vi/docs/interaction-testing")
  })

  test("follows the framework on show: Angular has its own number, and native code has no line", async () => {
    const [row] = SCENARIO_COVERAGE
    const container = document.createElement("div")
    const root = createRoot(container)
    await act(async () => root.render(<ComponentDoc spec={covered[0]!} />))
    const shown = async (framework: FrameworkId) => {
      await act(async () => setFramework(framework))
      return container.querySelector('[data-slot="tested"]')?.textContent
    }
    for (const framework of ["vue", "svelte"] as const) expect(await shown(framework)).toContain(String(row!.web))
    expect(await shown("angular")).toBe(`Tested with ${row!.angular} shared interaction scenarios, in unit tests`)
    if (covered[0]!.native) expect(await shown("swiftui")).toBeUndefined()
    await act(async () => root.unmount())
  })
})
