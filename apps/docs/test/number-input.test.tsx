// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/number-input.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { NumberInput } from "@/registry/werewolf/ui/number-input"
import { controlsFor } from "@/lib/previews"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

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

  test("step buttons stack, do not cover each other, and draw no border", () => {
    const { container } = mount(<NumberInput defaultValue={1} />)
    const group = container.querySelector('[data-slot="number-input-buttons"]')!
    expect(group.classList.contains("flex-col-reverse")).toBe(true)
    expect(group.classList.contains("pointer-coarse:flex-row")).toBe(false)
    expect(group.classList.contains("pointer-coarse:w-(--size-target-min)")).toBe(true)
    for (const button of container.querySelectorAll("button")) {
      for (const name of ["relative", "before:pointer-events-none", "border-0"]) {
        expect(button.classList.contains(name), name).toBe(true)
      }
      expect(button.classList.contains("pointer-coarse:border-s")).toBe(false)
      expect(button.classList.contains("pointer-coarse:border-border")).toBe(false)
    }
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
      expect(button.querySelector("svg")?.getAttribute("width")).toBe("16")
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

describe("NumberInput matches components/number-input.spec.json", () => {
  test("every bound class appears on its documented part", () => {
    const { container } = mount(<NumberInput size="md" placeholder="Amount" />)
    const part = (name: string) => {
      if (name === "root") return classesOn(container.querySelector('[data-slot="number-input"]'))
      if (name === "input" || name === "placeholder") return classesOn(container.querySelector('[data-slot="number-input-input"]'))
      if (name === "decrement") return classesOn(container.querySelector('button[aria-label="Decrease"]'))
      if (name === "increment") return classesOn(container.querySelector('button[aria-label="Increase"]'))
      return new Set<string>()
    }
    const alias = (binding: ReturnType<typeof bindingsFor>[number]) => {
      if (binding.part === "root" && binding.state === "focus-visible") return binding.className.replace("focus-visible:", "has-focus-visible:")
      if (binding.part === "root" && binding.state === "disabled") return binding.property === "background-color"
        ? "data-disabled:bg-background-disabled"
        : "data-disabled:text-text-disabled"
      if (binding.part === "root" && binding.state === "invalid") return "has-aria-invalid:border-border-danger"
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
