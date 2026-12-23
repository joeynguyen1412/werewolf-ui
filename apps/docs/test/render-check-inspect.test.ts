// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"

import { PLANTED } from "../scripts/nightly-render-check.mjs"
import { inspect } from "../../../packages/cli/src/render-check.mjs"

/** jsdom has no layout: each element takes the box in its data-box attribute, and an ::after only with a size in data-after. */
function layout(html: string) {
  vi.restoreAllMocks()
  document.body.innerHTML = html
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const [x, y, width, height] = (this.getAttribute("data-box") ?? "0,0,0,0").split(",").map(Number)
    return { x, y, width, height, left: x, top: y, right: x + width, bottom: y + height } as DOMRect
  })
  const computed = window.getComputedStyle.bind(window)
  vi.spyOn(window, "getComputedStyle").mockImplementation((el, pseudo) => {
    const after = pseudo === "::after" && el.getAttribute("data-after")?.split(",")
    if (!after) return pseudo ? ({ content: "none" } as CSSStyleDeclaration) : computed(el)
    return { content: '""', position: "absolute", pointerEvents: after[2] ?? "auto", width: `${after[0]}px`, height: `${after[1]}px`, minWidth: "0px", minHeight: "0px" } as CSSStyleDeclaration
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ""
})

const small = (touch = true) => inspect({ touch }).map((finding) => finding.where)

describe("which small controls are findings", () => {
  it("counts an ::after that fills the card, unless a press goes through it", () => {
    layout('<a href="#f" data-box="10,10,122,18" data-after="256,56" style="padding:1px">invoice.pdf</a>')
    expect(small()).toEqual([])
    layout('<a href="#f" data-box="10,10,122,18" data-after="256,56,none" style="padding:1px">invoice.pdf</a>')
    expect(small()).toEqual(['a "invoice.pdf"'])
  })

  it("measures a disabled control with its hit area, though nothing on it takes a press", () => {
    layout('<button disabled style="pointer-events:none" data-box="10,10,36,36" data-after="44,44,none">Save</button>')
    expect(small()).toEqual([])
  })

  it("still sees the control planted to prove that the nightly check works", () => {
    const [, body] = PLANTED.split(/<body[^>]*>/)
    layout(body.replace(/<(a|button) /, '<$1 data-box="0,0,10,10" '))
    expect(small()).toHaveLength(1)
    expect(small(false)).toHaveLength(1)
  })

  it("lets a link of plain text be one line tall while nothing else is within reach", () => {
    layout('<a href="#a" data-box="10,10,40,20">Docs</a><a href="#b" data-box="70,10,70,20">Changelog</a>')
    expect(small()).toEqual([])
    expect(small(false)).toEqual([])
  })

  it("still reports text links stacked too close together", () => {
    layout('<a href="#a" data-box="10,10,40,20">Docs</a><a href="#b" data-box="10,31,40,20">Changelog</a>')
    expect(small()).toEqual(['a "Docs"', 'a "Changelog"'])
    expect(inspect({ touch: true })[0].note).toBe("40x20px, needs 24px or more room around it")
  })

  it("still reports a text link right beside a button", () => {
    layout('<a href="#a" data-box="10,10,40,20">Docs</a><button data-box="10,31,200,44">Save</button>')
    expect(small()).toEqual(['a "Docs"'])
  })

  it.each([
    ["a filled link", '<a href="#a" style="background-color:rgb(1,1,1)" data-box="10,10,40,20">Docs</a>'],
    ["a link in the site navigation", '<nav><a href="#a" data-box="10,10,40,20">Docs</a></nav>'],
    ["a link without text", '<a href="#a" aria-label="Home" data-box="10,10,40,20"><svg></svg></a>'],
    ["a button", '<button data-box="10,10,40,20">Docs</button>'],
  ])("keeps the full size for %s", (_, html) => {
    layout(html)
    expect(small()).toHaveLength(1)
    expect(inspect({ touch: true })[0].note).toBe("40x20px, needs 44px")
  })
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
