// PhoneInput's country list is placed while it still scales in, which moves every edge but those it grows from. jsdom
// has no layout, so the field, the list and the scale are stubbed here; phone-input-dialog.mjs measures the real ones.
import { afterEach, expect, test, vi } from "vitest"
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils"

import { PhoneInput } from "@/registry/werewolf/vue/ui/phone-input"

Element.prototype.scrollIntoView ||= () => {}

const WIDTH = 288
const HEIGHT = 286
const SCALE = 0.95
// Where the containing block of position: fixed starts, as in a layer with a transform and no top layer.
const ORIGIN = { x: 30, y: 20 }

let wrapper: VueWrapper<any>
afterEach(() => {
  wrapper.unmount()
  document.body.innerHTML = ""
  vi.restoreAllMocks()
})

test.each([
  ["under the field", 100, { left: 100 - ORIGIN.x, top: 100 + 36 + 4 - ORIGIN.y }],
  ["over the field", 700, { left: 100 - ORIGIN.x, top: 700 - 4 - HEIGHT - ORIGIN.y }],
])("the list lines up with the field %s while it scales in", async (_, fieldTop, expected) => {
  const slot = (element: Element) => element.getAttribute("data-slot")
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
    return slot(this) === "phone-input-content" ? WIDTH : 0
  })
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
    return slot(this) === "phone-input-content" ? HEIGHT : 0
  })
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    if (slot(this) === "phone-input-group") return new DOMRect(100, fieldTop, 300, 36)
    if (slot(this) !== "phone-input-content") return new DOMRect()
    const { style, dataset } = this as HTMLElement
    const x = ORIGIN.x + parseFloat(style.left) + (WIDTH * (1 - SCALE)) / 2
    const y = ORIGIN.y + parseFloat(style.top) + (dataset.side === "top" ? HEIGHT * (1 - SCALE) : 0)
    return new DOMRect(x, y, WIDTH * SCALE, HEIGHT * SCALE)
  })

  wrapper = mount(PhoneInput, { attachTo: document.body }) as VueWrapper<any>
  document.querySelector<HTMLElement>('[data-slot="phone-input-country"]')!.click()
  await flushPromises()
  // Placed again, now with the side it turned out to be on.
  window.dispatchEvent(new Event("resize"))
  await new Promise((resolve) => setTimeout(resolve, 50))
  await flushPromises()

  const { style } = document.querySelector<HTMLElement>('[data-slot="phone-input-content"]')!
  expect({ left: parseFloat(style.left), top: parseFloat(style.top) }).toEqual({ left: expect.closeTo(expected.left, 1), top: expect.closeTo(expected.top, 1) })
})
