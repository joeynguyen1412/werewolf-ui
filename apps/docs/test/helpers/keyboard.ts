import { act } from "react"
import { expect } from "vitest"

type Orientation = "vertical" | "horizontal" | "both"

export async function pressKey(target: Element, key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
  await act(async () => {
    target.dispatchEvent(event)
  })
  return event
}

const forwardKey = (orientation: Orientation, dir: "ltr" | "rtl") =>
  orientation === "vertical" ? "ArrowDown" : dir === "rtl" ? "ArrowLeft" : "ArrowRight"
const backKey = (orientation: Orientation, dir: "ltr" | "rtl") =>
  orientation === "vertical" ? "ArrowUp" : dir === "rtl" ? "ArrowRight" : "ArrowLeft"

export async function expectRovingFocus(
  items: HTMLElement[],
  { orientation = "horizontal", loop = true, dir = "ltr", tabStop = true }: { orientation?: Orientation; loop?: boolean; dir?: "ltr" | "rtl"; tabStop?: boolean } = {},
) {
  expect(items.length).toBeGreaterThan(1)
  if (tabStop) expect(items.filter((item) => item.tabIndex === 0)).toHaveLength(1)
  const forward = forwardKey(orientation, dir)
  const back = backKey(orientation, dir)
  const last = items.length - 1

  act(() => items[0].focus())
  await pressKey(items[0], forward)
  expect(document.activeElement).toBe(items[1])
  if (tabStop) expect(items.map((item) => item.tabIndex)).toEqual(items.map((_, index) => (index === 1 ? 0 : -1)))
  await pressKey(items[1], back)
  expect(document.activeElement).toBe(items[0])

  await pressKey(items[0], "End")
  expect(document.activeElement).toBe(items[last])
  await pressKey(items[last], "Home")
  expect(document.activeElement).toBe(items[0])

  await pressKey(items[0], back)
  expect(document.activeElement).toBe(loop ? items[last] : items[0])
  act(() => items[last].focus())
  await pressKey(items[last], forward)
  expect(document.activeElement).toBe(loop ? items[0] : items[last])
}

export async function expectListNavigation(
  input: HTMLElement,
  options: () => HTMLElement[],
  { loop = false, homeEnd = true }: { loop?: boolean; homeEnd?: boolean } = {},
) {
  const activeIndex = () => options().findIndex((option) => option.id === input.getAttribute("aria-activedescendant"))
  const highlighted = () => options().findIndex((option) => option.hasAttribute("data-highlighted"))
  const count = options().length
  expect(count).toBeGreaterThan(1)

  if (homeEnd) await pressKey(input, "Home")
  expect(activeIndex()).toBe(0)
  await pressKey(input, "ArrowDown")
  expect(activeIndex()).toBe(1)
  if (highlighted() !== -1) expect(highlighted()).toBe(1)
  await pressKey(input, "ArrowUp")
  expect(activeIndex()).toBe(0)
  await pressKey(input, "ArrowUp")
  expect(activeIndex()).toBe(loop ? count - 1 : 0)
  if (homeEnd) await pressKey(input, "End")
  else for (let step = 0; step < count; step += 1) await pressKey(input, "ArrowDown")
  expect(activeIndex()).toBe(count - 1)
  await pressKey(input, "ArrowDown")
  expect(activeIndex()).toBe(loop ? 0 : count - 1)
}

export async function expectEscapeRestoresFocus(
  trigger: HTMLElement,
  openAction: () => void | Promise<void>,
  layer: () => Element | null,
) {
  act(() => trigger.focus())
  await act(async () => {
    await openAction()
  })
  expect(layer()).not.toBeNull()
  await pressKey(document.activeElement ?? trigger, "Escape")
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  expect(layer()).toBeNull()
  expect(document.activeElement).toBe(trigger)
}

export async function expectTypeahead(container: HTMLElement, items: HTMLElement[], labels: string[]) {
  const initials = labels.map((label) => label[0].toLowerCase())
  const letter = initials.find((initial) => initials.filter((other) => other === initial).length > 1)
  expect(letter, "two labels need the same first letter").toBeDefined()
  const matches = initials.flatMap((initial, index) => (initial === letter ? [index] : []))
  const after = (current: number) => matches.find((index) => index > current) ?? matches[0]

  act(() => items[0].focus())
  await pressKey(document.activeElement ?? container, letter!)
  const first = after(0)
  expect(items.indexOf(document.activeElement as HTMLElement)).toBe(first)
  await pressKey(document.activeElement ?? container, letter!)
  expect(items.indexOf(document.activeElement as HTMLElement)).toBe(after(first))
}

export async function expectKeySteps(
  target: Element,
  read: () => string | number,
  steps: { key: string; init?: KeyboardEventInit; expected: string | number }[],
) {
  for (const { key, init, expected } of steps) {
    await pressKey(target, key, init)
    expect(read(), key).toBe(expected)
  }
}
