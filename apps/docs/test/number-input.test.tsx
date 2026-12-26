// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/number-input.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { NumberInput, scrubDirection, scrubPixelsPerStep, scrubStepSize } from "@/registry/werewolf/ui/number-input"
import { controlsFor } from "@/lib/previews"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// jsdom has no PointerEvent, so the drag tests dispatch a MouseEvent subclass that still carries pointerId.
if (typeof PointerEvent !== "function") {
  class ScrubPointerEvent extends MouseEvent {
    pointerId: number
    pointerType: string

    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init)
      this.pointerId = init.pointerId ?? 0
      this.pointerType = init.pointerType ?? "mouse"
    }
  }
  Object.defineProperty(globalThis, "PointerEvent", { value: ScrubPointerEvent, configurable: true, writable: true })
}

const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const classesOn = (element: Element | null) => new Set(element?.classList ?? [])
const numberSpec = spec as ComponentSpec
const sizes = numberSpec.props.size.values as ("sm" | "md" | "lg" | "xl")[]
const roots: { root: Root; container: HTMLDivElement }[] = []

function mount(node: React.ReactNode) {
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  act(() => root.render(node))
  return { container, rerender: (next: React.ReactNode) => act(() => root.render(next)) }
}

function withScrub(node: React.ReactNode): React.ReactNode {
  if (!React.isValidElement(node) || node.type !== NumberInput) return node
  return React.cloneElement(node as React.ReactElement<{ scrub?: boolean }>, { scrub: true })
}

function mountScrub(node: React.ReactNode) {
  const mounted = mount(withScrub(node))
  return { ...mounted, rerender: (next: React.ReactNode) => mounted.rerender(withScrub(next)) }
}

afterEach(() => {
  for (const { root, container } of roots.splice(0)) {
    act(() => root.unmount())
    container.remove()
  }
  vi.useRealTimers()
})

function inputOf(container: HTMLElement) {
  return container.querySelector<HTMLInputElement>('input[role="spinbutton"]')!
}

function typeText(input: HTMLInputElement, value: string) {
  act(() => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
    setter.call(input, value)
    input.dispatchEvent(new Event("input", { bubbles: true }))
  })
}

function press(input: HTMLInputElement, key: string) {
  act(() => input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })))
}

describe("NumberInput", () => {
  test("unmount stops a repeating step button", () => {
    const { container, rerender } = mount(<NumberInput defaultValue={0} />)
    vi.useFakeTimers()
    const up = container.querySelector('button[aria-label="Increase"]')!
    act(() => up.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true })))
    act(() => vi.advanceTimersByTime(450))
    expect(inputOf(container).value).toBe("1")
    rerender(null)
    expect(vi.getTimerCount()).toBe(0)
  })

  test("renders a text spinbutton with formatted value and accessible bounds", () => {
    const out = html(<NumberInput defaultValue={1000} min={0} max={5000} locale="en-US" />)
    expect(out).toContain('type="text"')
    expect(out).not.toContain('type="number"')
    expect(out).toContain('inputMode="numeric"')
    expect(out).toContain('role="spinbutton"')
    expect(out).toContain('aria-valuenow="1000"')
    expect(out).toContain('aria-valuemin="0"')
    expect(out).toContain('aria-valuemax="5000"')
    expect(out).toContain('value="1,000"')
    expect(out).not.toContain("number-input-scrubber")
  })

  test("uses numeric input mode only for a non-negative integer range", () => {
    expect(html(<NumberInput min={0} step={1} />)).toContain('inputMode="numeric"')
    expect(html(<NumberInput min={0} step={0.5} />)).toContain('inputMode="decimal"')
    expect(html(<NumberInput step={1} />)).toContain('inputMode="decimal"')
    expect(html(<NumberInput min={-2} step={1} />)).toContain('inputMode="decimal"')
  })

  test("uses named step buttons in decrement then increment order and skips them in Tab", () => {
    const out = html(<NumberInput defaultValue={2} decrementLabel="Subtract" incrementLabel="Add" />)
    expect(out).toMatch(/aria-label="Subtract"[^>]*tabindex="-1"/)
    expect(out).toMatch(/aria-label="Add"[^>]*tabindex="-1"/)
    expect(out.indexOf('aria-label="Subtract"')).toBeLessThan(out.indexOf('aria-label="Add"'))
    expect(out).toContain("tabler-icon-chevron-down")
    expect(out).toContain("tabler-icon-chevron-up")
  })

  test("disables the matching step button at min and max", () => {
    const out = html(<NumberInput defaultValue={2} min={2} max={2.5} step={0.5} />)
    expect(out.match(/<button[^>]*disabled=""/g)).toHaveLength(1)
  })

  test("clearing reports null once and keeps the editing field empty", () => {
    const onValueChange = vi.fn()
    const { container } = mount(<NumberInput defaultValue={12} onValueChange={onValueChange} />)
    const input = inputOf(container)
    act(() => input.focus())
    typeText(input, "")
    expect(onValueChange).toHaveBeenCalledTimes(1)
    expect(onValueChange).toHaveBeenLastCalledWith(null)
    expect(input.value).toBe("")
    act(() => input.blur())
    expect(onValueChange).toHaveBeenCalledTimes(1)
  })

  test("blurring an untouched empty value does not report a clear", () => {
    const onValueChange = vi.fn()
    const { container } = mount(<NumberInput onValueChange={onValueChange} />)
    const input = inputOf(container)
    act(() => input.focus())
    act(() => input.blur())
    expect(onValueChange).not.toHaveBeenCalled()
  })

  test("parses locale separators and commits the rounded number on Enter", () => {
    const onValueChange = vi.fn()
    const { container } = mount(<NumberInput defaultValue={0} locale="de-DE" step={0.5} onValueChange={onValueChange} />)
    const input = inputOf(container)
    act(() => input.focus())
    typeText(input, "1.234,7")
    press(input, "Enter")
    expect(onValueChange).toHaveBeenLastCalledWith(1234.5)
    expect(input.getAttribute("aria-valuenow")).toBe("1234.5")
    expect(input.value).toBe("1234,5")
  })

  test("formats currency while blurred and shows a plain localized number while focused", () => {
    const { container } = mount(
      <NumberInput defaultValue={1000} locale="vi-VN" formatOptions={{ style: "currency", currency: "VND" }} />
    )
    const input = inputOf(container)
    expect(input.value).toContain("₫")
    act(() => input.focus())
    expect(input.value).toBe("1000")
    expect(input.getAttribute("aria-valuetext")).toContain("₫")
  })

  test("marks invalid text without changing the value or calling onValueChange", () => {
    const onValueChange = vi.fn()
    const { container } = mount(<NumberInput defaultValue={3} onValueChange={onValueChange} />)
    const input = inputOf(container)
    act(() => input.focus())
    typeText(input, "three")
    press(input, "Enter")
    expect(input.getAttribute("aria-invalid")).toBe("true")
    expect(input.getAttribute("aria-valuenow")).toBe("3")
    expect(onValueChange).not.toHaveBeenCalled()
  })

  test("clamps and rounds on blur, or preserves an out-of-range value as invalid when clampOnBlur is false", () => {
    const onValueChange = vi.fn()
    const first = mount(<NumberInput defaultValue={2} min={0} max={10} step={2} onValueChange={onValueChange} />)
    const input = inputOf(first.container)
    act(() => input.focus())
    typeText(input, "99")
    act(() => input.blur())
    expect(onValueChange).toHaveBeenLastCalledWith(10)

    const other = mount(<NumberInput defaultValue={2} min={0} max={10} clampOnBlur={false} />)
    const invalidInput = inputOf(other.container)
    act(() => invalidInput.focus())
    typeText(invalidInput, "99")
    act(() => invalidInput.blur())
    expect(invalidInput.getAttribute("aria-invalid")).toBe("true")
    expect(invalidInput.value).toBe("99")
  })

  test("supports arrows, page steps, Home, End, and clamping", () => {
    const onValueChange = vi.fn()
    const { container } = mount(<NumberInput defaultValue={4} min={0} max={20} step={2} largeStep={10} onValueChange={onValueChange} />)
    const input = inputOf(container)
    press(input, "ArrowUp")
    expect(onValueChange).toHaveBeenLastCalledWith(6)
    press(input, "PageUp")
    expect(onValueChange).toHaveBeenLastCalledWith(16)
    press(input, "End")
    expect(onValueChange).toHaveBeenLastCalledWith(20)
    press(input, "ArrowUp")
    expect(onValueChange).toHaveBeenCalledTimes(3)
    press(input, "Home")
    expect(onValueChange).toHaveBeenLastCalledWith(0)
    press(input, "PageDown")
    expect(onValueChange).toHaveBeenCalledTimes(4)
  })

  test("submits the plain number through a hidden input and keeps required on the text input", () => {
    const out = html(<NumberInput name="price" defaultValue={1000} required />)
    expect(out).toContain('type="hidden" name="price" value="1000"')
    expect(out).toContain('type="text"')
    expect(out).toContain('required=""')
  })

  test("read-only stays focusable, hides step buttons, and sets its root state", () => {
    const out = html(<NumberInput defaultValue={4} readOnly />)
    expect(out).toContain('data-read-only="true"')
    expect(out).toContain('readOnly=""')
    expect(out).not.toContain('aria-label="Decrease"')
    expect(out).not.toContain('data-slot="number-input-scrubber"')
    expect(out).not.toContain("tabindex=\"-1\"")
  })

  test("step buttons can be hidden and disabled blocks edits", () => {
    expect(html(<NumberInput showStepButtons={false} />)).not.toContain('aria-label="Increase"')
    const { container } = mount(<NumberInput defaultValue={4} disabled />)
    const input = inputOf(container)
    expect(input.disabled).toBe(true)
    expect(container.querySelectorAll("button:disabled")).toHaveLength(2)
    expect(container.querySelector("[data-slot=\"number-input\"]")?.getAttribute("data-disabled")).toBe("true")
  })

  test("a step button at min or max does not mark the field disabled", () => {
    const { container } = mount(<NumberInput defaultValue={1} min={1} max={10} />)
    const root = container.querySelector("[data-slot=\"number-input\"]")!
    expect(container.querySelector<HTMLButtonElement>('button[aria-label="Decrease"]')!.disabled).toBe(true)
    expect(container.querySelector<HTMLButtonElement>('button[aria-label="Increase"]')!.disabled).toBe(false)
    expect(root.getAttribute("data-disabled")).toBeNull()
    expect(root.className).toContain("data-disabled:border-dashed")
    expect(root.className).not.toContain("has-disabled:")
  })

  test("press and hold repeats after a short delay without adding a second click on release", () => {
    vi.useFakeTimers()
    const onValueChange = vi.fn()
    const { container } = mount(<NumberInput defaultValue={0} onValueChange={onValueChange} />)
    const button = container.querySelector<HTMLButtonElement>('button[aria-label="Increase"]')!
    act(() => button.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true })))
    act(() => vi.advanceTimersByTime(550))
    expect(onValueChange).toHaveBeenCalledTimes(2)
    act(() => button.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, cancelable: true })))
    act(() => button.click())
    expect(onValueChange).toHaveBeenCalledTimes(2)
  })

  test("holding a step button keeps stepping from the latest value", () => {
    vi.useFakeTimers()
    const onValueChange = vi.fn()
    const { container } = mount(<NumberInput defaultValue={0} onValueChange={onValueChange} />)
    const button = container.querySelector<HTMLButtonElement>('button[aria-label="Increase"]')!
    act(() => button.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true })))
    act(() => vi.advanceTimersByTime(450 + 100 * 4))
    act(() => button.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, cancelable: true })))
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([1, 2, 3, 4, 5])
    expect(inputOf(container).getAttribute("aria-valuenow")).toBe("5")
  })

  test("step buttons point aria-controls at the input id, including a custom id", () => {
    const { container } = mount(<NumberInput id="guests" />)
    expect(inputOf(container).id).toBe("guests")
    for (const button of container.querySelectorAll("button")) expect(button.getAttribute("aria-controls")).toBe("guests")
    const generated = mount(<NumberInput />).container
    const id = inputOf(generated).id
    expect(id).not.toBe("")
    for (const button of generated.querySelectorAll("button")) expect(button.getAttribute("aria-controls")).toBe(id)
  })

  test("step buttons stack between a vertical and a horizontal rule, and do not cover each other", () => {
    const { container } = mount(<NumberInput defaultValue={1} />)
    const root = container.querySelector('[data-slot="number-input"]')!
    const group = container.querySelector('[data-slot="number-input-buttons"]')!
    expect(root.classList.contains("rounded-element")).toBe(true)
    expect(root.classList.contains("border-border-strong")).toBe(true)
    expect(root.classList.contains("gap-xs")).toBe(true)
    expect(root.classList.contains("overflow-hidden")).toBe(true)
    expect(root.classList.contains("pe-0")).toBe(false)
    expect(group.classList.contains("flex-col-reverse")).toBe(true)
    expect(group.classList.contains("pointer-coarse:flex-row")).toBe(false)
    expect(group.classList.contains("pointer-coarse:w-(--size-target-min)")).toBe(true)
    for (const name of ["w-8", "border-s", "border-border-strong", "before:border-t", "before:border-border-strong", "before:h-px", "before:top-1/2", "-ms-xs", "-me-xs"]) {
      expect(group.classList.contains(name), name).toBe(true)
    }
    expect(group.classList.contains("w-5")).toBe(false)
    expect(group.classList.contains("w-10")).toBe(false)
    expect(group.classList.contains("border-border")).toBe(false)
    const wide = mount(<NumberInput defaultValue={1} size="xl" />).container
    expect(wide.querySelector('[data-slot="number-input-buttons"]')!.classList.contains("-me-sm")).toBe(true)
    expect(wide.querySelector('[data-slot="number-input-buttons"]')!.classList.contains("-me-xs")).toBe(false)
    for (const button of container.querySelectorAll("button")) {
      for (const name of ["relative", "before:pointer-events-none", "border-0", "rounded-none"]) {
        expect(button.classList.contains(name), name).toBe(true)
      }
      expect(button.classList.contains("pointer-coarse:border-s")).toBe(false)
      expect(button.classList.contains("pointer-coarse:border-border")).toBe(false)
    }
    const atMin = mount(<NumberInput defaultValue={0} min={0} />).container
    expect(atMin.querySelector<HTMLButtonElement>('button[aria-label="Decrease"]')!.disabled).toBe(true)
    expect(atMin.querySelector('[data-slot="number-input-buttons"]')!.classList.contains("border-s")).toBe(true)
    expect(atMin.querySelector('[data-slot="number-input-buttons"]')!.classList.contains("before:border-t")).toBe(true)
  })

  test("fixed text is a sunken segment, and the step buttons sit before a trailing unit", () => {
    const out = html(<NumberInput defaultValue={12} leadingText="$" trailingText="kg" aria-describedby="hint" />)
    const leading = out.match(/<span data-slot="number-input-leading" data-position="leading" id="([^"]+)" class="([^"]*)">\$<\/span>/)
    expect(leading).not.toBeNull()
    expect(leading![2]).toContain("bg-background-sunken")
    expect(leading![2]).toContain("border-e")
    const trailing = out.match(/<span data-slot="number-input-trailing" data-position="trailing" id="([^"]+)" class="([^"]*)">kg<\/span>/)
    expect(trailing).not.toBeNull()
    expect(trailing![2]).toContain("bg-background-sunken")
    expect(trailing![2]).toContain("border-s")
    expect(out.indexOf('aria-label="Decrease"')).toBeLessThan(out.indexOf("number-input-trailing"))
    expect(out).toMatch(new RegExp(`aria-describedby="hint ${leading![1]} ${trailing![1]}"`))
    expect(out).toContain("overflow-hidden")
    expect(out).toContain("ps-0")
    expect(out).toContain("pe-0")
    expect(out).not.toContain("-ms-xs")
    expect(out).not.toContain("-me-xs")
    expect(out).not.toContain("-me-sm")
  })

  test("the docs preview has one control per name, so the props panel has unique keys", () => {
    const names = controlsFor(numberSpec).map((control) => control.name)
    expect(names).toContain("invalid")
    expect(new Set(names).size).toBe(names.length)
  })

  test("value aligns to the start and enabled step icons use icon-primary", () => {
    const { container } = mount(<NumberInput defaultValue={3} min={0} max={10} invalid />)
    const input = inputOf(container)
    expect(input.classList.contains("text-start")).toBe(true)
    expect(input.classList.contains("text-end")).toBe(false)
    for (const button of container.querySelectorAll("button")) {
      expect(button.disabled).toBe(false)
      expect(button.classList.contains("[&_svg]:text-icon-primary")).toBe(true)
      expect(button.classList.contains("[&_svg]:text-icon-secondary")).toBe(false)
      expect(button.classList.contains("border-0")).toBe(true)
      expect(button.classList.contains("pointer-coarse:border-s")).toBe(false)
      expect(button.querySelector("svg")?.getAttribute("width")).toBe("12")
      expect(button.querySelector("svg")?.classList.contains("size-icon-sm")).toBe(true)
    }
  })

  test("clicking a step button keeps the formatted display", () => {
    const { container } = mount(<NumberInput defaultValue={999} locale="en-US" />)
    act(() => container.querySelector<HTMLButtonElement>('button[aria-label="Increase"]')!.click())
    expect(inputOf(container).value).toBe("1,000")
  })

  test("is a text input with a decimal or numeric input mode, never type number", () => {
    const input = inputOf(mount(<NumberInput step={0.5} />).container)
    expect(input.type).toBe("text")
    expect(input.getAttribute("inputmode")).toBe("decimal")
  })
})

function scrubberOf(container: HTMLElement) {
  const scrubber = container.querySelector<HTMLElement>('[data-slot="number-input-scrubber"]')
  if (!scrubber) throw new Error("missing scrubber")
  return scrubber
}

function pointer(target: EventTarget, type: string, init: PointerEventInit) {
  act(() => {
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, ...init }))
  })
}

function pressScrubber(scrubber: HTMLElement, x = 0, y = 0) {
  pointer(scrubber, "pointerdown", { clientX: x, clientY: y })
}

function moveScrubber(x: number, y = 0, init: PointerEventInit = {}) {
  pointer(document, "pointermove", { clientX: x, clientY: y, ...init })
}

function releaseScrubber(x: number, y = 0, type: "pointerup" | "pointercancel" = "pointerup") {
  pointer(document, type, { clientX: x, clientY: y })
}

describe("NumberInput scrubber", () => {
  test("drag distance, shift, alt and vertical travel set the step size", () => {
    expect(scrubPixelsPerStep(false, 0)).toBe(8)
    expect(scrubPixelsPerStep(true, 0)).toBe(32)
    expect(scrubPixelsPerStep(false, 48)).toBe(16)
    expect(scrubPixelsPerStep(false, -48)).toBe(16)
    expect(scrubPixelsPerStep(true, 48)).toBe(64)
    expect(scrubStepSize(false, 1, 10)).toBe(1)
    expect(scrubStepSize(true, 1, 10)).toBe(10)
    const host = document.createElement("div")
    const child = document.createElement("span")
    host.append(child)
    document.documentElement.setAttribute("dir", "rtl")
    expect(scrubDirection(child)).toBe(-1)
    host.setAttribute("dir", "ltr")
    expect(scrubDirection(child)).toBe(1)
    host.setAttribute("dir", "rtl")
    expect(scrubDirection(child)).toBe(-1)
    document.documentElement.removeAttribute("dir")
  })

  test("renders a pointer handle at every size and drops it when scrubbing is off or the field is read-only", () => {
    for (const size of sizes) {
      const plain = mount(<NumberInput size={size} defaultValue={1} />).container
      expect(plain.querySelector('[data-slot="number-input-scrubber"]')).toBeNull()
      expect(plain.querySelector('[data-slot="number-input"]')!.classList.contains("cursor-ew-resize")).toBe(false)
      expect(inputOf(plain).classList.contains("cursor-ew-resize")).toBe(false)
      for (const button of plain.querySelectorAll("button")) {
        expect(button.classList.contains("cursor-ew-resize")).toBe(false)
      }

      const { container } = mountScrub(<NumberInput size={size} defaultValue={1} />)
      const icon = scrubberOf(container).querySelector("svg")
      expect(icon?.getAttribute("class")).toContain("tabler-icon-ruler-3")
      expect(icon?.getAttribute("width")).toBe(size === "xl" ? "20" : "16")
      expect(icon?.classList.contains(size === "xl" ? "size-icon-lg" : "size-icon-md")).toBe(true)
      expect(container.querySelector('[data-slot="number-input"]')!.classList.contains("cursor-ew-resize")).toBe(true)
      expect(inputOf(container).classList.contains("cursor-ew-resize")).toBe(true)
      for (const button of container.querySelectorAll("button")) {
        expect(button.classList.contains("cursor-ew-resize")).toBe(true)
      }
    }
    expect(html(<NumberInput />)).not.toContain("cursor-ew-resize")
    expect(html(<NumberInput scrub={false} />)).not.toContain("number-input-scrubber")
    const readOnly = html(<NumberInput readOnly scrub defaultValue={4} />)
    expect(readOnly).not.toContain("number-input-scrubber")
    expect(readOnly).not.toContain("cursor-ew-resize")
    const { container } = mountScrub(<NumberInput defaultValue={4} showStepButtons={false} />)
    expect(scrubberOf(container).getAttribute("aria-hidden")).toBe("true")
    expect(container.querySelector("button")).toBeNull()
    const field = container.querySelector('[data-slot="number-input"]')!
    expect(field.classList.contains("cursor-ew-resize")).toBe(true)
    expect(inputOf(container).classList.contains("cursor-ew-resize")).toBe(true)
    expect(field.classList.contains("pe-0")).toBe(false)
    expect(field.classList.contains("overflow-hidden")).toBe(false)
    const disabled = mountScrub(<NumberInput defaultValue={4} disabled />).container
    const disabledRoot = disabled.querySelector('[data-slot="number-input"]')!
    expect(disabledRoot.classList.contains("data-disabled:cursor-default")).toBe(true)
    expect(inputOf(disabled).classList.contains("disabled:cursor-default")).toBe(true)
    const placed = html(<NumberInput defaultValue={12} leadingText="$" trailingText="kg" scrub />)
    expect(placed.indexOf("number-input-leading")).toBeLessThan(placed.indexOf("number-input-scrubber"))
    expect(placed.indexOf("number-input-scrubber")).toBeLessThan(placed.indexOf("number-input-input"))
    expect(placed.indexOf('aria-label="Decrease"')).toBeLessThan(placed.indexOf("number-input-trailing"))
  })

  test("dragging right increases by step, a short drag does not, and a click focuses the field", () => {
    const onValueChange = vi.fn()
    const { container } = mountScrub(<NumberInput defaultValue={4} onValueChange={onValueChange} />)
    const scrubber = scrubberOf(container)
    const input = inputOf(container)
    pressScrubber(scrubber, 0, 0)
    expect(container.querySelector("[data-slot=\"number-input\"]")?.getAttribute("data-dragging")).toBe("true")
    expect(document.body.style.cursor).toBe("ew-resize")
    expect(document.activeElement).not.toBe(input)
    moveScrubber(7)
    expect(onValueChange).not.toHaveBeenCalled()
    moveScrubber(8)
    expect(onValueChange).toHaveBeenLastCalledWith(5)
    releaseScrubber(8)
    expect(container.querySelector("[data-slot=\"number-input\"]")?.hasAttribute("data-dragging")).toBe(false)
    expect(document.body.style.cursor).toBe("")
    expect(document.activeElement).not.toBe(input)

    pressScrubber(scrubber, 0, 0)
    releaseScrubber(3, 1)
    expect(document.activeElement).toBe(input)
    expect(onValueChange).toHaveBeenCalledTimes(1)
  })

  test("slow drags accumulate, one move can cross several steps, and dragging left decreases", () => {
    const onValueChange = vi.fn()
    const { container } = mountScrub(<NumberInput defaultValue={10} min={0} max={40} step={1} onValueChange={onValueChange} />)
    const scrubber = scrubberOf(container)
    pressScrubber(scrubber, 0, 0)
    moveScrubber(2)
    moveScrubber(4)
    moveScrubber(6)
    expect(onValueChange).not.toHaveBeenCalled()
    moveScrubber(8)
    expect(onValueChange).toHaveBeenLastCalledWith(11)
    releaseScrubber(8)

    pressScrubber(scrubber, 100, 0)
    moveScrubber(60)
    expect(onValueChange).toHaveBeenLastCalledWith(6)
    expect(onValueChange).toHaveBeenCalledTimes(2)
    releaseScrubber(60)

    pressScrubber(scrubber, 0, 0)
    moveScrubber(40)
    expect(onValueChange).toHaveBeenLastCalledWith(11)
    expect(onValueChange).toHaveBeenCalledTimes(3)
  })

  test("shift, alt, both modifiers and vertical distance change how far a pixel moves the value", () => {
    const onValueChange = vi.fn()
    const { container } = mountScrub(<NumberInput defaultValue={0} min={0} max={100} step={1} largeStep={10} onValueChange={onValueChange} />)
    const scrubber = scrubberOf(container)

    pressScrubber(scrubber, 0, 0)
    moveScrubber(31, 0, { shiftKey: true })
    expect(onValueChange).not.toHaveBeenCalled()
    moveScrubber(32, 0, { shiftKey: true })
    expect(onValueChange).toHaveBeenLastCalledWith(1)
    releaseScrubber(32)

    pressScrubber(scrubber, 0, 0)
    moveScrubber(8, 0, { altKey: true })
    expect(onValueChange).toHaveBeenLastCalledWith(11)
    releaseScrubber(8)

    pressScrubber(scrubber, 0, 0)
    moveScrubber(31, 0, { shiftKey: true, altKey: true })
    expect(onValueChange).toHaveBeenCalledTimes(2)
    moveScrubber(32, 0, { shiftKey: true, altKey: true })
    expect(onValueChange).toHaveBeenLastCalledWith(21)
    releaseScrubber(32)

    pressScrubber(scrubber, 0, 0)
    moveScrubber(15, 48)
    expect(onValueChange).toHaveBeenCalledTimes(3)
    moveScrubber(16, 48)
    expect(onValueChange).toHaveBeenLastCalledWith(22)
    releaseScrubber(16, 48)

    pressScrubber(scrubber, 0, 0)
    moveScrubber(4)
    moveScrubber(8, 0, { altKey: true })
    expect(onValueChange).toHaveBeenCalledTimes(4)
    moveScrubber(12, 0, { altKey: true })
    expect(onValueChange).toHaveBeenLastCalledWith(32)
    releaseScrubber(12)
  })

  test("clamps at the bounds, then moves back on the next step, and an empty field starts at min or zero", () => {
    const onValueChange = vi.fn()
    const bounded = mountScrub(<NumberInput defaultValue={9} min={0} max={10} onValueChange={onValueChange} />)
    pressScrubber(scrubberOf(bounded.container), 0, 0)
    moveScrubber(40)
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([10])
    moveScrubber(80)
    expect(onValueChange).toHaveBeenCalledTimes(1)
    moveScrubber(72)
    expect(onValueChange).toHaveBeenLastCalledWith(9)
    releaseScrubber(72)

    const emptyDown = mountScrub(<NumberInput min={5} onValueChange={onValueChange} />)
    pressScrubber(scrubberOf(emptyDown.container), 0, 0)
    moveScrubber(-8)
    expect(onValueChange).toHaveBeenLastCalledWith(5)
    releaseScrubber(-8)

    const emptyUp = mountScrub(<NumberInput min={5} onValueChange={onValueChange} />)
    pressScrubber(scrubberOf(emptyUp.container), 0, 0)
    moveScrubber(8)
    expect(onValueChange).toHaveBeenLastCalledWith(6)
    releaseScrubber(8)

    const empty = mountScrub(<NumberInput onValueChange={onValueChange} />)
    pressScrubber(scrubberOf(empty.container), 0, 0)
    moveScrubber(-8)
    expect(onValueChange).toHaveBeenLastCalledWith(-1)
    releaseScrubber(-8)
  })

  test("right to left reverses the drag, including when the document and an ancestor disagree", () => {
    const onValueChange = vi.fn()
    const { container } = mountScrub(<NumberInput defaultValue={10} onValueChange={onValueChange} />)
    container.setAttribute("dir", "rtl")
    pressScrubber(scrubberOf(container), 0, 0)
    moveScrubber(16)
    expect(onValueChange).toHaveBeenLastCalledWith(8)
    releaseScrubber(16)

    document.documentElement.setAttribute("dir", "rtl")
    container.setAttribute("dir", "ltr")
    pressScrubber(scrubberOf(container), 0, 0)
    moveScrubber(8)
    expect(onValueChange).toHaveBeenLastCalledWith(9)
    releaseScrubber(8)
    document.documentElement.removeAttribute("dir")
  })

  test("uses a typed draft, ignores text that does not parse, and keeps the formatted value until the field is focused", () => {
    const onValueChange = vi.fn()
    const typed = mountScrub(<NumberInput defaultValue={4} onValueChange={onValueChange} />)
    const typedInput = inputOf(typed.container)
    act(() => typedInput.focus())
    typeText(typedInput, "15")
    pressScrubber(scrubberOf(typed.container), 0, 0)
    moveScrubber(8)
    expect(onValueChange).toHaveBeenLastCalledWith(16)
    expect(typedInput.value).toBe("16")
    releaseScrubber(8)

    const invalid = mountScrub(<NumberInput defaultValue={3} onValueChange={onValueChange} />)
    const invalidInput = inputOf(invalid.container)
    act(() => invalidInput.focus())
    typeText(invalidInput, "nope")
    act(() => invalidInput.blur())
    expect(invalidInput.getAttribute("aria-invalid")).toBe("true")
    pressScrubber(scrubberOf(invalid.container), 0, 0)
    moveScrubber(8)
    expect(onValueChange).toHaveBeenLastCalledWith(4)
    expect(invalidInput.getAttribute("aria-invalid")).toBeNull()
    expect(invalidInput.value).toBe("4")
    releaseScrubber(8)

    const money = mountScrub(
      <NumberInput defaultValue={1000} step={1000} locale="vi-VN" formatOptions={{ style: "currency", currency: "VND" }} />
    )
    const moneyInput = inputOf(money.container)
    pressScrubber(scrubberOf(money.container), 0, 0)
    moveScrubber(8)
    expect(moneyInput.value).toContain("₫")
    expect(moneyInput.value).not.toBe("2000")
    releaseScrubber(8)
    act(() => moneyInput.focus())
    pressScrubber(scrubberOf(money.container), 0, 0)
    moveScrubber(8)
    expect(moneyInput.value).toBe("3000")
    releaseScrubber(8)
  })

  test("escape restores the value and an uncommitted draft, and pointer cancel keeps the scrubbed value", () => {
    const onValueChange = vi.fn()
    const { container } = mountScrub(<NumberInput defaultValue={4} onValueChange={onValueChange} />)
    const input = inputOf(container)
    act(() => input.focus())
    typeText(input, "15")
    pressScrubber(scrubberOf(container), 0, 0)
    moveScrubber(8)
    expect(onValueChange).toHaveBeenLastCalledWith(16)
    act(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })))
    expect(onValueChange).toHaveBeenLastCalledWith(4)
    expect(input.value).toBe("15")
    expect(input.getAttribute("aria-valuenow")).toBe("4")
    expect(container.querySelector("[data-slot=\"number-input\"]")?.hasAttribute("data-dragging")).toBe(false)

    const canceled = mountScrub(<NumberInput defaultValue={4} onValueChange={onValueChange} />)
    pressScrubber(scrubberOf(canceled.container), 0, 0)
    moveScrubber(16)
    releaseScrubber(16, 0, "pointercancel")
    expect(onValueChange).toHaveBeenLastCalledWith(6)
    expect(document.activeElement).not.toBe(inputOf(canceled.container))
  })

  test("disabled, a secondary button and a second pointer do not scrub, and unmount restores the cursor", () => {
    const onValueChange = vi.fn()
    document.body.style.cursor = "help"
    const disabled = mountScrub(<NumberInput defaultValue={4} disabled onValueChange={onValueChange} />)
    expect(scrubberOf(disabled.container).className).toContain("in-data-disabled:text-icon-disabled")
    pressScrubber(scrubberOf(disabled.container), 0, 0)
    moveScrubber(40)
    expect(onValueChange).not.toHaveBeenCalled()
    expect(document.body.style.cursor).toBe("help")
    expect(disabled.container.querySelector("[data-slot=\"number-input\"]")?.hasAttribute("data-dragging")).toBe(false)

    const { container, rerender } = mountScrub(<NumberInput defaultValue={4} onValueChange={onValueChange} />)
    const scrubber = scrubberOf(container)
    pointer(scrubber, "pointerdown", { clientX: 0, clientY: 0, button: 2 })
    moveScrubber(24)
    expect(onValueChange).not.toHaveBeenCalled()

    pressScrubber(scrubber, 0, 0)
    pointer(document, "pointermove", { clientX: 24, clientY: 0, pointerId: 2 })
    expect(onValueChange).not.toHaveBeenCalled()
    moveScrubber(8)
    expect(onValueChange).toHaveBeenLastCalledWith(5)
    rerender(<NumberInput defaultValue={5} disabled onValueChange={onValueChange} />)
    moveScrubber(24)
    expect(onValueChange).toHaveBeenCalledTimes(1)
    expect(document.body.style.cursor).toBe("help")

    const live = mountScrub(<NumberInput defaultValue={1} />)
    pressScrubber(scrubberOf(live.container), 0, 0)
    expect(document.body.style.cursor).toBe("ew-resize")
    act(() => {
      const mounted = roots[roots.length - 1]
      mounted.root.unmount()
      mounted.container.remove()
      roots.pop()
    })
    expect(document.body.style.cursor).toBe("help")
    document.body.style.cursor = ""
  })

  test("a zero step still moves by one, the hidden field updates, and arrow keys still work after a drag", () => {
    const onValueChange = vi.fn()
    const { container } = mountScrub(<NumberInput name="qty" defaultValue={2} step={0} onValueChange={onValueChange} />)
    pressScrubber(scrubberOf(container), 0, 0)
    moveScrubber(8)
    expect(onValueChange).toHaveBeenLastCalledWith(3)
    expect(container.querySelector('input[type="hidden"]')?.getAttribute("value")).toBe("3")
    releaseScrubber(8)
    press(inputOf(container), "ArrowUp")
    expect(onValueChange).toHaveBeenLastCalledWith(4)
  })

  test("a controlled value follows the drag", () => {
    const calls: (number | null)[] = []
    function Harness({ start }: { start: number }) {
      const [value, setValue] = React.useState<number | null>(start)
      return (
        <NumberInput
          scrub
          value={value}
          min={0}
          max={20}
          onValueChange={(next) => {
            calls.push(next)
            setValue(next)
          }}
        />
      )
    }
    const { container } = mountScrub(<Harness start={4} />)
    pressScrubber(scrubberOf(container), 0, 0)
    moveScrubber(16)
    expect(calls).toEqual([6])
    expect(inputOf(container).getAttribute("aria-valuenow")).toBe("6")
    releaseScrubber(16)
  })

  test("dragging the value or the leading text starts a scrub, and a short press still focuses", () => {
    const onValueChange = vi.fn()
    const { container } = mountScrub(<NumberInput defaultValue={4} leadingText="$" onValueChange={onValueChange} />)
    const input = inputOf(container)
    pointer(input, "pointerdown", { clientX: 0, clientY: 0 })
    expect(container.querySelector("[data-slot=\"number-input\"]")?.getAttribute("data-dragging")).toBe("true")
    moveScrubber(8)
    expect(onValueChange).toHaveBeenCalledWith(5)
    moveScrubber(16)
    expect(onValueChange).toHaveBeenLastCalledWith(6)
    moveScrubber(24)
    expect(onValueChange).toHaveBeenLastCalledWith(7)
    releaseScrubber(24)

    pointer(input, "pointerdown", { clientX: 0, clientY: 0 })
    releaseScrubber(2)
    expect(document.activeElement).toBe(input)

    const leading = container.querySelector<HTMLElement>("[data-slot=\"number-input-leading\"]")!
    pointer(leading, "pointerdown", { clientX: 0, clientY: 0 })
    moveScrubber(8)
    expect(onValueChange).toHaveBeenLastCalledWith(8)
    moveScrubber(16)
    expect(onValueChange).toHaveBeenLastCalledWith(9)
    releaseScrubber(16)

    act(() => input.focus())
    pointer(input, "pointerdown", { clientX: 0, clientY: 0 })
    moveScrubber(8)
    expect(onValueChange).toHaveBeenLastCalledWith(10)
    moveScrubber(16)
    expect(onValueChange).toHaveBeenLastCalledWith(11)
    releaseScrubber(16)
  })

  test("a press on a step button does not start a scrub, and the icon has no hover overlay of its own", () => {
    const onValueChange = vi.fn()
    const { container } = mountScrub(<NumberInput defaultValue={4} onValueChange={onValueChange} />)
    const increase = container.querySelector<HTMLButtonElement>('button[aria-label="Increase"]')!
    pointer(increase, "pointerdown", { clientX: 0, clientY: 0 })
    expect(container.querySelector("[data-slot=\"number-input\"]")?.hasAttribute("data-dragging")).toBe(false)
    pointer(increase, "pointerup", { clientX: 0, clientY: 0 })
    increase.click()
    expect(onValueChange).toHaveBeenCalledWith(5)
    expect(scrubberOf(container).classList.contains("hover:overlay-hover")).toBe(false)
    expect(scrubberOf(container).classList.contains("active:overlay-pressed")).toBe(false)
    expect(scrubberOf(container).classList.contains("cursor-ew-resize")).toBe(false)
  })

  test("a short press on the field still focuses it", () => {
    const { container } = mountScrub(<NumberInput defaultValue={1} />)
    const root = container.querySelector<HTMLElement>("[data-slot=\"number-input\"]")!
    pointer(root, "pointerdown", { clientX: 0, clientY: 0 })
    pointer(document, "pointerup", { clientX: 2, clientY: 1 })
    expect(document.activeElement).toBe(inputOf(container))
  })

  test("a fractional step, the default large step, touch and read-only mid-drag stay on the contract", () => {
    const onValueChange = vi.fn()
    const fine = mountScrub(<NumberInput defaultValue={1.5} min={0} max={10} step={0.1} onValueChange={onValueChange} />)
    pressScrubber(scrubberOf(fine.container), 0, 0)
    moveScrubber(8)
    expect(onValueChange).toHaveBeenLastCalledWith(1.6)
    releaseScrubber(8)

    const touch = mountScrub(<NumberInput defaultValue={2} onValueChange={onValueChange} />)
    pointer(scrubberOf(touch.container), "pointerdown", { clientX: 0, clientY: 0, pointerType: "touch" })
    pointer(document, "pointermove", { clientX: 8, clientY: 0, pointerType: "touch" })
    expect(onValueChange).toHaveBeenLastCalledWith(3)
    releaseScrubber(8)

    const coarse = mountScrub(<NumberInput defaultValue={4} min={0} max={100} onValueChange={onValueChange} />)
    pressScrubber(scrubberOf(coarse.container), 0, 0)
    moveScrubber(8, 0, { altKey: true })
    expect(onValueChange).toHaveBeenLastCalledWith(14)
    releaseScrubber(8)

    const locked = mountScrub(<NumberInput defaultValue={5} onValueChange={onValueChange} />)
    pressScrubber(scrubberOf(locked.container), 0, 0)
    moveScrubber(8)
    expect(onValueChange).toHaveBeenLastCalledWith(6)
    locked.rerender(<NumberInput defaultValue={5} readOnly onValueChange={onValueChange} />)
    expect(locked.container.querySelector("[data-slot=\"number-input-scrubber\"]")).toBeNull()
    moveScrubber(24)
    expect(onValueChange).toHaveBeenCalledTimes(4)
    expect(document.body.style.cursor).toBe("")
  })
})

describe("NumberInput matches components/number-input.spec.json", () => {
  test("every bound class appears on its documented part", () => {
    const { container } = mount(<NumberInput size="md" placeholder="Amount" scrub />)
    const part = (name: string) => {
      if (name === "root") return classesOn(container.querySelector('[data-slot="number-input"]'))
      if (name === "input" || name === "placeholder") return classesOn(container.querySelector('[data-slot="number-input-input"]'))
      if (name === "decrement") return classesOn(container.querySelector('button[aria-label="Decrease"]'))
      if (name === "increment") return classesOn(container.querySelector('button[aria-label="Increase"]'))
      if (name === "decrementIcon" || name === "incrementIcon") {
        const button = container.querySelector(`button[aria-label="${name === "decrementIcon" ? "Decrease" : "Increase"}"]`)
        return new Set([...classesOn(button), ...classesOn(button?.querySelector("svg") ?? null)])
      }
      if (name === "stepButtons" || name === "stepDivider" || name === "stepRule") {
        return classesOn(container.querySelector('[data-slot="number-input-buttons"]'))
      }
      if (name === "scrubber") return classesOn(container.querySelector('[data-slot="number-input-scrubber"]'))
      return new Set<string>()
    }
    const alias = (binding: ReturnType<typeof bindingsFor>[number]) => {
      if (binding.part === "root" && binding.state === "focus-visible") return binding.className.replace("focus-visible:", "has-focus-visible:")
      if (binding.part === "root" && binding.state === "disabled") return binding.property === "background-color"
        ? "data-disabled:bg-background-disabled"
        : "data-disabled:text-text-disabled"
      if (binding.part === "root" && binding.state === "invalid") return "has-aria-invalid:border-border-danger"
      if ((binding.part === "decrementIcon" || binding.part === "incrementIcon") && (binding.property === "width" || binding.property === "height")) {
        return "size-icon-sm"
      }
      if (binding.part === "stepButtons" && binding.property === "width") return "w-8"
      if (binding.part === "stepRule") return `before:${binding.className}`
      return binding.className
    }
    const missing = bindingsFor(numberSpec, { size: "md" })
      .filter((binding) => !part(binding.part).has(alias(binding)))
      .map((binding) => `${binding.part}.${binding.property}: ${alias(binding)}`)
    expect(missing).toEqual([])
  })

  test.each(sizes)("size=%s has its spec token classes", (size) => {
    const { container } = mount(<NumberInput size={size} />)
    const root = classesOn(container.querySelector('[data-slot="number-input"]'))
    for (const binding of bindingsFor(numberSpec, { size }).filter((b) => b.scope === `size=${size}` && b.part === "root")) {
      expect(root, `${size}: ${binding.className}`).toContain(binding.className)
    }
  })
})
