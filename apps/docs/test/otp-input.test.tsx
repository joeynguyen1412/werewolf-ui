// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/otp-input.spec.json"
import { bindingsFor, type Binding, type ComponentSpec } from "@/lib/spec"
import { OtpInput, otpGroupClassName } from "@/registry/werewolf/ui/otp-input"
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const classesOn = (element: Element | null) => new Set(element?.classList ?? [])
const otpSpec = spec as ComponentSpec
const sizes = otpSpec.props.size.values as ("md" | "lg" | "xl")[]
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
})

function inputOf(container: HTMLElement) {
  return container.querySelector<HTMLInputElement>('input[data-slot="otp-input-input"]')!
}

function slotsOf(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLElement>('[data-slot="otp-input-slot"]')]
}

function typeText(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
  act(() => {
    setter.call(input, value)
    input.dispatchEvent(new Event("input", { bubbles: true }))
  })
}

describe("OtpInput", () => {
  test("renders one text input over aria-hidden slots with the platform fill", () => {
    const out = html(<OtpInput length={6} />)
    expect(out.match(/<input /g)).toHaveLength(1)
    expect(out).toContain('inputMode="numeric"')
    expect(out).toContain('autoComplete="one-time-code"')
    expect(out).toContain('maxLength="6"')
    expect(out.match(/data-slot="otp-input-slot"/g)).toHaveLength(6)
    expect(out).toContain('aria-hidden="true"')
  })

  test("shows the initial value as one character per slot", () => {
    const out = html(<OtpInput defaultValue="123456" />)
    expect(out).toContain('value="123456"')
    const chars = [...html(<OtpInput defaultValue="123456" />).matchAll(/data-slot="otp-input-slot"[^>]*><span[^>]*>(\d)<\/span>/g)]
    expect(chars.map((m) => m[1])).toEqual(["1", "2", "3", "4", "5", "6"])
  })

  test("filters non-digits, extra characters and letters per pattern", () => {
    const onValueChange = vi.fn()
    const { container } = mount(<OtpInput length={4} onValueChange={onValueChange} />)
    const input = inputOf(container)
    typeText(input, "1a2b3c4d5")
    expect(onValueChange).toHaveBeenLastCalledWith("1234")
    expect(input.value).toBe("1234")

    const alpha = mount(<OtpInput length={4} pattern="alphanumeric" />)
    typeText(inputOf(alpha.container), "1a2b3c")
    expect(inputOf(alpha.container).value).toBe("1a2b")
    expect(inputOf(alpha.container).getAttribute("inputmode")).toBe("text")
  })

  test("typing fills slots and a rejected character does not accumulate", () => {
    const { container } = mount(<OtpInput length={3} />)
    const input = inputOf(container)
    typeText(input, "12")
    expect(slotsOf(container).map((slot) => slot.textContent)).toEqual(["1", "2", ""])
    typeText(input, "12x")
    expect(input.value).toBe("12")
    typeText(input, "123")
    expect(slotsOf(container).map((slot) => slot.textContent)).toEqual(["1", "2", "3"])
  })

  test("onComplete fires once per transition to a full code, not on re-renders", () => {
    const onComplete = vi.fn()
    const first = mount(<OtpInput length={3} onComplete={onComplete} />)
    typeText(inputOf(first.container), "12")
    expect(onComplete).not.toHaveBeenCalled()
    typeText(inputOf(first.container), "123")
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(onComplete).toHaveBeenLastCalledWith("123")
    // A same-length replacement keeps the code complete, so it does not refire.
    typeText(inputOf(first.container), "124")
    expect(onComplete).toHaveBeenCalledTimes(1)

    const second = mount(<OtpInput length={3} onComplete={onComplete} />)
    typeText(inputOf(second.container), "999")
    expect(onComplete).toHaveBeenCalledTimes(2)

    // A controlled re-render with the same full code does not refire.
    const third = mount(<OtpInput length={3} value="999" onComplete={onComplete} />)
    third.rerender(<OtpInput length={3} value="999" onComplete={onComplete} />)
    expect(onComplete).toHaveBeenCalledTimes(2)
  })

  test("the focused next slot shows the accent caret bar, only while focused", () => {
    const { container } = mount(<OtpInput length={4} defaultValue="12" />)
    const input = inputOf(container)
    expect(container.querySelector(".bg-accent-hot")).toBeNull()
    act(() => input.focus())
    expect(slotsOf(container)[2].querySelector(".bg-accent-hot")).not.toBeNull()
    expect(slotsOf(container)[0].querySelector(".bg-accent-hot")).toBeNull()
    act(() => input.blur())
    expect(container.querySelector(".bg-accent-hot")).toBeNull()
  })

  test("only the active slot is marked for the focus ring, and it stays on the last slot once full", () => {
    const active = (container: HTMLElement) => slotsOf(container).map((slot) => slot.hasAttribute("data-active"))
    const { container } = mount(<OtpInput length={4} defaultValue="12" />)
    const input = inputOf(container)
    expect(active(container)).toEqual([false, false, false, false])
    act(() => input.focus())
    expect(active(container)).toEqual([false, false, true, false])
    typeText(input, "1234")
    expect(active(container)).toEqual([false, false, false, true])
    act(() => input.blur())
    expect(active(container)).toEqual([false, false, false, false])
  })

  test("renders six joined cells in one group by default: no gap, shared borders, outer corners round", () => {
    const { container } = mount(<OtpInput />)
    const groups = container.querySelectorAll<HTMLElement>('[data-slot="otp-input-group"]')
    expect(groups).toHaveLength(1)
    expect(groups[0].querySelectorAll('[data-slot="otp-input-slot"]')).toHaveLength(6)
    expect(container.querySelector('[data-slot="otp-input-separator"]')).toBeNull()
    expect(inputOf(container).maxLength).toBe(6)
    const group = classesOn(groups[0])
    expect([...group].some((cls) => cls.startsWith("gap-"))).toBe(false)
    for (const cls of [
      "rounded-element",
      "shadow-panel",
      "[&>*:not(:first-child)]:rounded-s-none",
      "[&>*:not(:last-child)]:rounded-e-none",
      "[&>*:not(:last-child)]:border-e-0",
    ])
      expect(group.has(cls), cls).toBe(true)
    // One shadow around the block: a shadow per cell would fall on its neighbour.
    for (const slot of slotsOf(container)) expect(classesOn(slot).has("shadow-panel")).toBe(false)
    expect(groups[0].getAttribute("aria-hidden")).toBe("true")
  })

  test("the focused active cell rises over its neighbours and keeps its end border for the ring", () => {
    const { container } = mount(<OtpInput />)
    const root = classesOn(container.querySelector('[data-slot="otp-input"]'))
    const active = "has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:"
    for (const cls of ["border-focus-ring", "bg-background-raised", "ring-2", "ring-accent", "glow-accent", "z-sticky", "border-e"]) expect(root.has(active + cls), cls).toBe(true)
    expect(root.has("isolate")).toBe(true)
    expect(classesOn(slotsOf(container)[0]).has("relative")).toBe(true)
  })

  test('variant="split" draws eight cells as two joined groups of four with a dash between them', () => {
    const onValueChange = vi.fn()
    const { container } = mount(<OtpInput variant="split" pattern="alphanumeric" onValueChange={onValueChange} />)
    const root = container.querySelector('[data-slot="otp-input"]')!
    expect(root.getAttribute("data-variant")).toBe("split")
    const groups = [...container.querySelectorAll<HTMLElement>('[data-slot="otp-input-group"]')]
    expect(groups.map((group) => group.querySelectorAll('[data-slot="otp-input-slot"]').length)).toEqual([4, 4])
    const separators = root.querySelectorAll('[data-slot="otp-input-separator"]')
    expect(separators).toHaveLength(1)
    expect(separators[0].previousElementSibling).toBe(groups[0])
    expect(separators[0].nextElementSibling).toBe(groups[1])
    expect(separators[0].getAttribute("aria-hidden")).toBe("true")
    for (const group of groups) expect(group.className).toBe(otpGroupClassName)
    // Still one input carrying the whole code across both groups.
    const input = inputOf(container)
    expect(container.querySelectorAll("input")).toHaveLength(1)
    expect(input.maxLength).toBe(8)
    typeText(input, "ab12cd34")
    expect(onValueChange).toHaveBeenLastCalledWith("ab12cd34")
    expect(slotsOf(container).map((slot) => slot.textContent)).toEqual(["a", "b", "1", "2", "c", "d", "3", "4"])
  })

  test("split follows an explicit length, the first group taking the extra cell", () => {
    const sizes = (node: React.ReactElement) => {
      const { container } = mount(node)
      return [...container.querySelectorAll('[data-slot="otp-input-group"]')].map((group) => group.children.length)
    }
    expect(sizes(<OtpInput variant="split" length={6} />)).toEqual([3, 3])
    expect(sizes(<OtpInput variant="split" length={5} />)).toEqual([3, 2])
    expect(sizes(<OtpInput variant="joined" length={8} />)).toEqual([8])
  })

  test("the active cell moves across the dash of a split field", () => {
    const { container } = mount(<OtpInput variant="split" defaultValue="1234" />)
    const input = inputOf(container)
    act(() => input.focus())
    const slots = slotsOf(container)
    expect(slots.findIndex((slot) => slot.hasAttribute("data-active"))).toBe(4)
    expect(slots[4].querySelector(".bg-accent-hot")).not.toBeNull()
  })

  test("defaults to size lg and has no sm", () => {
    const { container } = mount(<OtpInput />)
    const classes = classesOn(container.querySelector('[data-slot="otp-input-slot"]'))
    expect(classes.has("h-element-lg")).toBe(true)
    expect(otpSpec.props.size.default).toBe("lg")
    expect(otpSpec.props.size.values).not.toContain("sm")
  })

  test("invalid sets aria-invalid and the danger border on every slot; disabled follows the field language", () => {
    const plain = html(<OtpInput />)
    expect(plain).not.toContain('aria-invalid="true"')
    const invalid = mount(<OtpInput invalid />)
    expect(inputOf(invalid.container).getAttribute("aria-invalid")).toBe("true")
    expect(invalid.container.querySelectorAll(".border-border-danger")).toHaveLength(6)
    const disabled = mount(<OtpInput disabled />)
    expect(inputOf(disabled.container).disabled).toBe(true)
    expect(disabled.container.querySelectorAll(".bg-background-disabled")).toHaveLength(0)
    expect(disabled.container.querySelectorAll(".border-dashed.border-border-strong.bg-transparent.text-text-disabled")).toHaveLength(6)
    expect(disabled.container.querySelector('[data-slot="otp-input-group"]')?.classList.contains("shadow-none")).toBe(true)
  })

  test("controlled value drives the slots and typing reports through onValueChange", () => {
    const onValueChange = vi.fn()
    const { container, rerender } = mount(<OtpInput length={4} value="12" onValueChange={onValueChange} />)
    expect(slotsOf(container).map((slot) => slot.textContent)).toEqual(["1", "2", "", ""])
    typeText(inputOf(container), "123")
    expect(onValueChange).toHaveBeenLastCalledWith("123")
    rerender(<OtpInput length={4} value="1234" onValueChange={onValueChange} />)
    expect(slotsOf(container).map((slot) => slot.textContent)).toEqual(["1", "2", "3", "4"])
  })
})

describe("OtpInput matches components/otp-input.spec.json", () => {
  test("every bound class appears on its documented part", () => {
    const { container } = mount(<OtpInput size="md" />)
    const focused = mount(<OtpInput size="md" />)
    act(() => inputOf(focused.container).focus())
    const invalid = mount(<OtpInput size="md" invalid />)
    const disabled = mount(<OtpInput size="md" disabled />)
    const split = mount(<OtpInput size="md" variant="split" />)
    // State bindings land on parts of their own mounts, so swap part() to the mount that shows the state.
    const stateMount = (state?: string) => (state === "invalid" ? invalid : state === "disabled" ? disabled : state === "focus-visible" ? focused : { container })
    const alias = (binding: Binding) => {
      // The input is a sibling of the slots, so the root carries has-[input:focus-visible] and targets the active
      // slot from there: one class on the root draws the ring on that slot only.
      if (binding.part === "slot" && binding.state === "focus-visible")
        return `has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:${binding.className.replace("focus-visible:", "")}`
      if (binding.state === "disabled" || binding.state === "invalid") {
        const prefixes = ["disabled:", "aria-invalid:", "motion-safe:"]
        return prefixes.reduce((cls, prefix) => cls.replaceAll(prefix, ""), binding.className)
      }
      return binding.className
    }
    const partOf = (binding: Binding) => {
      const { container: c } = stateMount(binding.state)
      if (binding.part === "root") return classesOn(c.querySelector('[data-slot="otp-input"]'))
      if (binding.part === "group") return classesOn(c.querySelector('[data-slot="otp-input-group"]'))
      if (binding.part === "separator") return classesOn(split.container.querySelector('[data-slot="otp-input-separator"]'))
      if (binding.part === "slot" && binding.state === "focus-visible")
        return classesOn(c.querySelector('[data-slot="otp-input"]'))
      if (binding.part === "slot") return classesOn(c.querySelector('[data-slot="otp-input-slot"]'))
      if (binding.part === "input") return classesOn(c.querySelector('input[data-slot="otp-input-input"]'))
      if (binding.part === "caret") return classesOn(focused.container.querySelector('[data-slot="otp-input"] .bg-accent-hot'))
      return new Set<string>()
    }
    const missing = bindingsFor(otpSpec, { size: "md" })
      .filter((binding) => !partOf(binding).has(alias(binding)))
      .map((binding) => `${binding.part}.${binding.property}: ${alias(binding)}`)
    expect(missing).toEqual([])
  })

  test.each(sizes)("size=%s has its spec token classes", (size) => {
    const { container } = mount(<OtpInput size={size} />)
    const classes = classesOn(container.querySelector('[data-slot="otp-input-slot"]'))
    expect(classes.has(`h-element-${size}`)).toBe(true)
    expect(classes.has(`w-element-${size}`)).toBe(true)
  })
})
