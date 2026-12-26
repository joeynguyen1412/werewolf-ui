// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test } from "vitest"
import { followKeyboard } from "@/registry/werewolf/lib/sheet-keyboard"

// jsdom has no layout, so each test gives the sheet the sizes a phone measured. The numbers of the first test are the
// event editor on an Android phone: a 595px page area, 273px of it reported as visible, 222px of header and buttons.
let viewport: EventTarget & { height: number; offsetTop: number; scale: number }
let resized: (() => void) | undefined
let stop: (() => void) | undefined

const size = (node: HTMLElement, sizes: { offsetHeight?: number; clientHeight?: number; scrollHeight?: number }) => {
  for (const [name, value] of Object.entries(sizes)) Object.defineProperty(node, name, { configurable: true, value })
}
const place = (node: HTMLElement, top: number, bottom: number) => {
  node.getBoundingClientRect = () => ({ top, bottom, height: bottom - top, width: 360, left: 0, right: 360, x: 0, y: top, toJSON: () => ({}) })
}
const keyboard = (visible: number) => {
  viewport.height = visible
  viewport.dispatchEvent(new Event("resize"))
}

function sheet({ nested, fixed, form }: { nested: boolean; fixed: number; form: number }) {
  document.body.innerHTML = nested
    ? `<div id="sheet"><div data-slot="sheet-body"><h2>Event</h2><form><div id="scroller" style="overflow-y:auto"><input></div><button>Save</button></form></div></div>`
    : `<div id="sheet"><h2>Event</h2><div data-slot="sheet-body" id="scroller"><input></div><button>Save</button></div>`
  const content = document.getElementById("sheet")!
  const scroller = document.getElementById("scroller")!
  const shown = Math.min(form, 595 * 0.75 - fixed)
  // The clear border takes its room at once, while the sheet still has its old height: it eases to the new one.
  const covered = () => parseFloat(content.style.getPropertyValue("--sheet-keyboard-inset") || "0")
  size(content, { offsetHeight: fixed + shown })
  size(scroller, { scrollHeight: form })
  Object.defineProperty(scroller, "clientHeight", { get: () => Math.max(shown - covered(), 0) })
  const field = document.querySelector("input")!
  const scrolled = { sheet: [] as number[], scroller: [] as number[] }
  content.scrollBy = ((o: ScrollToOptions) => scrolled.sheet.push(o.top!)) as typeof content.scrollBy
  scroller.scrollBy = ((o: ScrollToOptions) => scrolled.scroller.push(o.top!)) as typeof scroller.scrollBy
  return { content, scroller, field, scrolled }
}

beforeEach(() => {
  viewport = Object.assign(new EventTarget(), { height: 595, offsetTop: 0, scale: 1 })
  Object.defineProperty(window, "visualViewport", { configurable: true, value: viewport })
  Object.defineProperty(window, "innerHeight", { configurable: true, value: 595 })
  globalThis.ResizeObserver = class {
    constructor(callback: () => void) {
      resized = callback
    }
    observe() {}
    unobserve() {}
    disconnect() {
      resized = undefined
    }
  } as unknown as typeof ResizeObserver
})

afterEach(() => {
  stop?.()
  stop = undefined
  delete (window as { visualViewport?: unknown }).visualViewport
  delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver
})

for (const nested of [false, true]) {
  const where = nested ? "a form that scrolls inside the body" : "the sheet's own body"

  test(`${where}: a header and buttons that leave a field no room stop being fixed`, () => {
    const { content, field } = sheet({ nested, fixed: 222, form: 700 })
    stop = followKeyboard(content)
    expect(content.dataset.keyboard).toBeUndefined()
    field.focus()
    keyboard(273)
    expect(content.dataset.keyboard).toBe("tight")
    expect(content.style.getPropertyValue("--sheet-keyboard-inset")).toBe("322px")
    keyboard(595)
    expect(content.dataset.keyboard).toBeUndefined()
    expect(content.style.getPropertyValue("--sheet-keyboard-inset")).toBe("")
  })

  test(`${where}: with room for the field the header and the buttons stay fixed`, () => {
    const { content, field } = sheet({ nested, fixed: 120, form: 700 })
    stop = followKeyboard(content)
    field.focus()
    keyboard(273)
    expect(content.dataset.keyboard).toBe("open")
  })
}

test("a short form that still fits whole stays as it is", () => {
  const { content, field } = sheet({ nested: false, fixed: 180, form: 70 })
  stop = followKeyboard(content)
  field.focus()
  keyboard(273)
  expect(content.dataset.keyboard).toBe("open")
})

test("a keyboard that grows or shrinks while open is judged again", () => {
  const { content, field } = sheet({ nested: true, fixed: 160, form: 700 })
  stop = followKeyboard(content)
  field.focus()
  keyboard(300)
  expect(content.dataset.keyboard).toBe("open")
  keyboard(250)
  expect(content.dataset.keyboard).toBe("tight")
  keyboard(300)
  expect(content.dataset.keyboard).toBe("open")
})

test("the field is revealed again once the sheet has eased to its new height", () => {
  const { content, scroller, field, scrolled } = sheet({ nested: true, fixed: 120, form: 700 })
  stop = followKeyboard(content)
  field.focus()
  place(scroller, 100, 400)
  place(field, 200, 236)
  keyboard(273)
  expect(scrolled.scroller).toEqual([])
  place(scroller, 80, 210)
  resized?.()
  expect(scrolled.scroller).toEqual([34])
})

test("a sheet that scrolls as a whole reveals the field above the keyboard, not above its own covered end", () => {
  const { content, field, scrolled } = sheet({ nested: true, fixed: 222, form: 700 })
  stop = followKeyboard(content)
  place(content, 16, 595)
  place(field, 300, 336)
  field.focus()
  keyboard(273)
  expect(scrolled.sheet).toEqual([71])
})

test("a field taller than the room shows its start", () => {
  const { content, field, scrolled } = sheet({ nested: true, fixed: 222, form: 700 })
  stop = followKeyboard(content)
  place(content, 16, 595)
  place(field, 100, 400)
  field.focus()
  keyboard(273)
  expect(scrolled.sheet).toEqual([76])
})
