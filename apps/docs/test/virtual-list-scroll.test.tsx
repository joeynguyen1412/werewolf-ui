// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { Command, CommandGroup, CommandItem, CommandSeparator } from "@/registry/werewolf/ui/command"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// jsdom has no layout, so this stands in for the part of a browser that a virtual list depends on: rows have a height
// while they are in the page and none once they are taken out, a ResizeObserver reports both, and scroll events and
// resize reports arrive once a frame.
const ROW: Record<string, number> = { "command-item": 36, "command-label": 28 }
const SEPARATOR = 9
let viewport = 600
const heightOf = (element: Element) => {
  if (!element.isConnected) return 0
  const slot = element.getAttribute("data-slot") ?? ""
  return slot === "command-list" ? viewport : (ROW[slot] ?? SEPARATOR)
}

const observers = new Set<LayoutObserver>()
class LayoutObserver {
  private reported = new Map<Element, number>()
  constructor(private callback: ResizeObserverCallback) { observers.add(this) }
  observe(element: Element) { this.reported.set(element, -1) }
  unobserve(element: Element) { this.reported.delete(element) }
  disconnect() { this.reported.clear() }
  deliver() {
    const changed = [...this.reported].filter(([element, last]) => heightOf(element) !== last).map(([element]) => element)
    for (const element of changed) this.reported.set(element, heightOf(element))
    if (changed.length) this.callback(changed.map((target) => ({ target }) as unknown as ResizeObserverEntry), this as unknown as ResizeObserver)
  }
}

const scrolled = new Set<Element>()
const offsets = new WeakMap<Element, number>()
const saved = (["clientHeight", "scrollTop"] as const).map((name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const)
const savedBox = Element.prototype.getBoundingClientRect

const GROUPS = Array.from({ length: 13 }, (_, group) => Array.from({ length: 20 }, (_, item) => `Group ${group} item ${item}`))
const ROWS = GROUPS.length * 20
const TOTAL = ROWS * 36 + GROUPS.length * 28 + (GROUPS.length - 1) * SEPARATOR

let host: HTMLDivElement
let root: Root
let errors: unknown[]

const list = () => host.querySelector<HTMLElement>('[data-slot="command-list"]')!
const total = () => parseFloat(host.querySelector<HTMLElement>('[data-slot="command-spacer"]')!.style.height)
const rowTop = (row: HTMLElement) => parseFloat(row.style.top)
const inView = () =>
  [...host.querySelectorAll<HTMLElement>('[role="option"]')]
    .filter((row) => rowTop(row) + 36 > list().scrollTop && rowTop(row) < list().scrollTop + viewport)
    .map((row) => row.textContent)

async function frame() {
  await act(async () => {
    const targets = [...scrolled]
    scrolled.clear()
    targets.forEach((element) => element.dispatchEvent(new Event("scroll")))
  })
  await act(async () => observers.forEach((observer) => observer.deliver()))
}
async function frames(count: number) { for (let index = 0; index < count; index += 1) await frame() }

beforeEach(async () => {
  viewport = 600
  errors = []
  observers.clear()
  vi.stubGlobal("ResizeObserver", LayoutObserver)
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get() { return heightOf(this) } })
  Object.defineProperty(HTMLElement.prototype, "scrollTop", {
    configurable: true,
    get() { return offsets.get(this) ?? 0 },
    set(value: number) {
      const spacer = this.querySelector('[data-slot="command-spacer"]') as HTMLElement | null
      const next = Math.min(Math.max(value, 0), Math.max(parseFloat(spacer?.style.height ?? "0") - viewport, 0))
      if (next === (offsets.get(this) ?? 0)) return
      offsets.set(this, next)
      scrolled.add(this)
    },
  })
  Element.prototype.getBoundingClientRect = function () { return { height: heightOf(this), width: 300 } as DOMRect }
  Element.prototype.scrollIntoView = function () {
    const row = this as HTMLElement
    const top = rowTop(row)
    if (top < list().scrollTop) list().scrollTop = top
    else if (top + 36 > list().scrollTop + viewport) list().scrollTop = top + 36 - viewport
  }
  host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host, { onUncaughtError: (error) => { errors.push(error) } })
  await act(async () => root.render(
    <Command label="Search">
      {GROUPS.flatMap((items, group) => [
        group > 0 && <CommandSeparator key={`separator ${group}`} />,
        <CommandGroup key={group} heading={`Group ${group}`}>
          {items.map((item) => <CommandItem key={item} value={item}>{item}</CommandItem>)}
        </CommandGroup>,
      ])}
    </Command>,
  ))
  await frames(2)
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
  Element.prototype.getBoundingClientRect = savedBox
  delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView
  for (const [name, descriptor] of saved)
    if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor)
    else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name]
})

test("a row that leaves the window as the phone keyboard opens keeps its size", async () => {
  const before = total()
  viewport = 270
  await frames(3)
  expect(total()).toBe(before)
})

test("the list settles, down to the end and back up, and shows every row on the way", async () => {
  viewport = 270
  await frames(3)
  let seen = new Set(inView())
  for (let step = 0; step < 200; step += 1) {
    list().scrollTop += 200
    await frame()
    inView().forEach((row) => seen.add(row))
  }
  await frames(3)
  expect(seen.size).toBe(ROWS)
  expect(total()).toBe(TOTAL)
  expect(list().scrollTop).toBe(TOTAL - 270)

  seen = new Set(inView())
  for (let step = 0; step < 200; step += 1) {
    list().scrollTop -= 200
    await frame()
    inView().forEach((row) => seen.add(row))
  }
  expect(errors).toEqual([])
  expect(seen.size).toBe(ROWS)
  expect(list().scrollTop).toBe(0)
})

test("a jump to the end measures the rows there without walking up the list", async () => {
  list().scrollTop = 1e6
  await frames(4)
  expect(errors).toEqual([])
  const mounted = host.querySelectorAll('[role="option"]').length
  expect(mounted).toBeLessThan(40)
  const settled = list().scrollTop
  await frames(4)
  expect(list().scrollTop).toBe(settled)
})

test("ArrowUp on the first option shows the last one", async () => {
  const input = host.querySelector("input")!
  await act(async () => {
    input.focus()
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }))
  })
  await frames(4)
  expect(inView()).toContain("Group 12 item 19")
})
