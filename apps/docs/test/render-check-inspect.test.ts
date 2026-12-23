// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"

import { inspect } from "../../../packages/cli/src/render-check.mjs"

/** jsdom has no layout: each element takes the box in its data-box attribute, and no element has a ::before. */
function layout(html: string) {
  document.body.innerHTML = html
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const [x, y, width, height] = (this.getAttribute("data-box") ?? "0,0,0,0").split(",").map(Number)
    return { x, y, width, height, left: x, top: y, right: x + width, bottom: y + height } as DOMRect
  })
  const computed = window.getComputedStyle.bind(window)
  vi.spyOn(window, "getComputedStyle").mockImplementation((el) => computed(el))
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ""
})

describe("where a finding is on the page", () => {
  it("gives the box of a control that is too small", () => {
    layout('<button data-box="10,900,20,20">Close</button>')
    expect(inspect({ touch: true })).toEqual([
      { name: "small-target", where: 'button "Close"', note: "20x20px, needs 44px", box: { x: 10, y: 900, width: 20, height: 20 } },
    ])
  })

  it("covers both boxes whose edges almost line up", () => {
    layout('<div><section style="border:1px solid" data-box="10,100,300,50">A</section><section style="border:1px solid" data-box="12,200,300,50">B</section></div>')
    const [finding] = inspect({ touch: false })
    expect(finding).toMatchObject({ name: "near-tangent", box: { x: 10, y: 100, width: 302, height: 150 } })
  })
})
