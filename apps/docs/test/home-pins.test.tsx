// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest"

import { COMPARE_PINS, litNotes, placePins } from "@/components/home/compare-pair"

const rect = (left: number, top: number, width: number, height: number) =>
  ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect

function mount(boxes: Record<string, DOMRect>) {
  document.body.innerHTML = `
    <div data-slot="compare">
      <div data-slot="compare-pins">
        ${[1, 2, 3].map((n) => `<span data-pin="before-${n}"></span><span data-pin="after-${n}"></span>`).join("")}
      </div>
      ${[1, 2, 3].map((n) => `<i data-pin-target="after-${n}" ${n === 3 ? 'data-pin-at="end"' : ""}></i>`).join("")}
    </div>`
  const container = document.querySelector<HTMLElement>('[data-slot="compare-pins"]')!
  container.getBoundingClientRect = () => boxes.frame
  for (const target of document.querySelectorAll<HTMLElement>("[data-pin-target]"))
    target.getBoundingClientRect = () => boxes[target.dataset.pinTarget!] ?? rect(0, 0, 0, 0)
  return container
}

const pin = (key: string) => document.querySelector<HTMLElement>(`[data-pin="${key}"]`)!

describe("placePins", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  test("an after pin lands on the middle of its element, in percent of the frame; end puts it on the right edge", () => {
    const container = mount({
      frame: rect(100, 50, 800, 500),
      "after-1": rect(300, 150, 100, 20),
      "after-2": rect(500, 250, 40, 20),
      "after-3": rect(700, 100, 100, 40),
    })
    const xs = placePins(container)
    expect(xs).not.toBeNull()
    expect(pin("after-1").style.left).toBe("31.25%")
    expect(pin("after-1").style.top).toBe("22%")
    expect(pin("after-2").style.left).toBe("52.5%")
    expect(pin("after-3").style.left).toBe("87.5%")
    expect(pin("after-3").style.top).toBe("14%")
  })

  test("a before pin maps through object-cover from the 1280x800 snapshot onto the frame", () => {
    // 1280x800 (1.6) frame: 1:1 with COMPARE_PINS.before
    const container = mount({
      frame: rect(0, 0, 800, 500),
      "after-1": rect(300, 150, 100, 20),
      "after-2": rect(500, 250, 40, 20),
      "after-3": rect(700, 100, 100, 40),
    })
    const xs = placePins(container)
    expect(xs).not.toBeNull()
    expect(pin("before-1").style.left).toBe(`${COMPARE_PINS.before[0].x.toFixed(2)}%`)
    expect(pin("before-1").style.top).toBe(`${COMPARE_PINS.before[0].y.toFixed(2)}%`)
    expect(xs!.before[1]).toBeCloseTo(COMPARE_PINS.before[1].x)
    expect(xs!.after[0]).toBeCloseTo(43.75)

    // Wider 2:1 frame (800x400): cover keeps width 1:1 and scales height by 500/400 = 1.25
    const wide = mount({
      frame: rect(0, 0, 800, 400),
      "after-1": rect(300, 150, 100, 20),
      "after-2": rect(500, 250, 40, 20),
      "after-3": rect(700, 100, 100, 40),
    })
    placePins(wide)
    expect(pin("before-1").style.left).toBe(`${COMPARE_PINS.before[0].x.toFixed(2)}%`)
    expect(parseFloat(pin("before-1").style.top)).toBeCloseTo(COMPARE_PINS.before[0].y * 1.25, 1)
  })

  test("a pin whose element is not there yet keeps its fallback place and the call says to try again", () => {
    const container = mount({
      frame: rect(0, 0, 800, 500),
      "after-1": rect(300, 150, 100, 20),
    })
    expect(placePins(container)).toBeNull()
    expect(pin("after-1").style.left).not.toBe("")
    expect(pin("after-2").style.left).toBe("")
  })

  test("an empty frame places nothing", () => {
    const container = mount({ frame: rect(0, 0, 0, 0) })
    expect(placePins(container)).toBeNull()
    expect(pin("after-1").style.left).toBe("")
  })

  test("the measured places decide which notes are lit", () => {
    const xs = { before: [10, 20, 30], after: [40, 60, 90] }
    expect(litNotes(50, xs)).toEqual({
      before: [true, true, true],
      after: [false, true, true],
    })
    expect(litNotes(50)).not.toEqual(litNotes(50, xs))
    expect(COMPARE_PINS.before).toHaveLength(3)
  })
})
