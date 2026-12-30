// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, test } from "vitest"

import spec from "../../../components/counter.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Counter } from "@/registry/werewolf/ui/counter"
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
} from "@/registry/werewolf/ui/field"

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const classesOn = (element: Element | null) =>
  new Set(element?.classList ?? [])
const counterSpec = spec as ComponentSpec
const sizes = counterSpec.props.size.values as ("sm" | "md" | "lg" | "xl")[]
const roots: { root: Root; container: HTMLDivElement }[] = []

function mount(node: React.ReactNode) {
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  act(() => root.render(node))
  return {
    container,
    rerender: (next: React.ReactNode) => act(() => root.render(next)),
  }
}

afterEach(() => {
  for (const { root, container } of roots.splice(0)) {
    act(() => root.unmount())
    container.remove()
  }
})

function inputOf(container: HTMLElement) {
  return container.querySelector<HTMLInputElement>('input[role="spinbutton"]')!
}

function press(input: HTMLInputElement, key: string) {
  act(() =>
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    ),
  )
}

function typeText(input: HTMLInputElement, value: string) {
  act(() => {
    input.focus()
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
    setter.call(input, value)
    input.dispatchEvent(new Event("input", { bubbles: true }))
  })
  act(() => input.blur())
}

describe("Counter", () => {
  test("renders a text spinbutton between a minus and a plus", () => {
    const out = html(<Counter defaultValue={2} min={1} max={8} />)
    expect(out).toContain('type="text"')
    expect(out).not.toContain('type="number"')
    expect(out).toContain('role="spinbutton"')
    expect(out).toContain('aria-valuenow="2"')
    expect(out).toContain('aria-valuemin="1"')
    expect(out).toContain('aria-valuemax="8"')
    expect(out).toContain('value="2"')
    expect(out.indexOf('aria-label="Decrease"')).toBeLessThan(
      out.indexOf('role="spinbutton"'),
    )
    expect(out.indexOf('role="spinbutton"')).toBeLessThan(
      out.indexOf('aria-label="Increase"'),
    )
    expect(out).toContain("tabler-icon-minus")
    expect(out).toContain("tabler-icon-plus")
    expect(out).toMatch(/aria-label="Decrease"[^>]*tabindex="-1"/)
    expect(out).toMatch(/aria-label="Increase"[^>]*tabindex="-1"/)
  })

  test("uses numeric input mode for a non-negative whole step", () => {
    expect(html(<Counter />)).toContain('inputMode="numeric"')
    expect(html(<Counter min={-2} />)).toContain('inputMode="decimal"')
    expect(html(<Counter step={0.5} />)).toContain('inputMode="decimal"')
  })

  test("steps from the buttons and stops at min and max", () => {
    const changes: number[] = []
    const { container } = mount(
      <Counter
        defaultValue={1}
        min={1}
        max={3}
        onValueChange={(value) => changes.push(value)}
      />,
    )
    const decrease = () =>
      container.querySelector<HTMLButtonElement>(
        'button[aria-label="Decrease"]',
      )!
    const increase = () =>
      container.querySelector<HTMLButtonElement>(
        'button[aria-label="Increase"]',
      )!
    expect(decrease().disabled).toBe(true)
    act(() => increase().click())
    expect(inputOf(container).value).toBe("2")
    act(() => increase().click())
    expect(inputOf(container).value).toBe("3")
    expect(increase().disabled).toBe(true)
    expect(changes).toEqual([2, 3])
  })

  test("arrow keys, Home and End change the value", () => {
    const { container } = mount(<Counter defaultValue={2} min={0} max={5} />)
    const input = inputOf(container)
    press(input, "ArrowUp")
    expect(input.value).toBe("3")
    press(input, "ArrowDown")
    expect(input.value).toBe("2")
    press(input, "End")
    expect(input.value).toBe("5")
    press(input, "Home")
    expect(input.value).toBe("0")
  })

  test("commits a typed number and drops text that does not parse", () => {
    const { container } = mount(<Counter defaultValue={2} min={0} max={10} />)
    const input = inputOf(container)
    typeText(input, "6")
    expect(input.value).toBe("6")
    typeText(input, "nope")
    expect(input.value).toBe("6")
  })

  test("submits the number on a hidden input", () => {
    const { container } = mount(<Counter name="guests" defaultValue={2} />)
    const hidden = () =>
      container.querySelector<HTMLInputElement>('input[type="hidden"]')!
    expect(hidden().name).toBe("guests")
    expect(hidden().value).toBe("2")
    expect(inputOf(container).name).toBe("")
    act(() =>
      container
        .querySelector<HTMLButtonElement>('button[aria-label="Increase"]')!
        .click(),
    )
    expect(hidden().value).toBe("3")
  })

  test("read only hides the buttons and disabled blocks them", () => {
    expect(html(<Counter defaultValue={2} readOnly />)).not.toContain(
      "<button",
    )
    const { container } = mount(<Counter defaultValue={2} disabled />)
    expect(
      container
        .querySelector("[data-slot=counter]")
        ?.getAttribute("data-disabled"),
    ).toBe("true")
    expect(
      container.querySelector<HTMLButtonElement>(
        'button[aria-label="Increase"]',
      )!.disabled,
    ).toBe(true)
  })

  test("the step buttons are soft icon buttons inset from the field edge", () => {
    const { container } = mount(<Counter defaultValue={2} />)
    const root = classesOn(container.querySelector('[data-slot="counter"]'))
    expect(root).toContain("p-2xs")
    expect(root).toContain("has-focus-visible:bg-background-well")
    expect(root).not.toContain("has-focus-visible:bg-background-raised")
    for (const name of ["Decrease", "Increase"]) {
      const button = classesOn(
        container.querySelector(`button[aria-label="${name}"]`),
      )
      expect(button).toContain("bg-accent-muted")
      expect(button).toContain("text-text-on-muted")
      expect(button).toContain("disabled:bg-background-disabled")
      expect(button).toContain(
        "rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))]",
      )
    }
  })

  test("a label inside Field points at the spinbutton", () => {
    const out = html(
      <Field>
        <FieldLabel>Guests</FieldLabel>
        <FieldControl>
          <Counter defaultValue={2} />
        </FieldControl>
        <FieldDescription>How many people are staying.</FieldDescription>
      </Field>,
    )
    const id = out.match(/<label[^>]* for="([^"]+)"/)?.[1]
    expect(id).toBeTruthy()
    expect(out).toContain(`id="${id}"`)
    expect(out).toMatch(
      new RegExp(
        `role="spinbutton"[^>]*id="${id}"|id="${id}"[^>]*role="spinbutton"`,
      ),
    )
  })

  test("rejects a step of 0 and a max that is not above min", () => {
    expect(() => html(<Counter step={0} />)).toThrow(
      /step must be greater than 0/,
    )
    expect(() => html(<Counter min={4} max={4} />)).toThrow(
      /max must be greater than min/,
    )
  })
})

describe("Counter matches components/counter.spec.json", () => {
  test("every bound class appears on its documented part", () => {
    const { container } = mount(<Counter defaultValue={2} />)
    const part = (name: string) => {
      if (name === "root")
        return classesOn(container.querySelector('[data-slot="counter"]'))
      if (name === "input")
        return classesOn(
          container.querySelector('[data-slot="counter-value"]'),
        )
      if (name === "decrement")
        return classesOn(
          container.querySelector('button[aria-label="Decrease"]'),
        )
      if (name === "increment")
        return classesOn(
          container.querySelector('button[aria-label="Increase"]'),
        )
      if (name === "decrementIcon" || name === "incrementIcon") {
        const button = container.querySelector(
          `button[aria-label="${name === "decrementIcon" ? "Decrease" : "Increase"}"]`,
        )
        return new Set([
          ...classesOn(button),
          ...classesOn(button?.querySelector("svg") ?? null),
        ])
      }
      return new Set<string>()
    }
    const alias = (binding: ReturnType<typeof bindingsFor>[number]) => {
      if (binding.part === "root" && binding.state === "focus-visible")
        return binding.className.replace(
          "focus-visible:",
          "has-focus-visible:",
        )
      if (binding.part === "root" && binding.state === "disabled") {
        return binding.property === "border-color"
          ? "data-disabled:border-border-strong"
          : "data-disabled:text-text-disabled"
      }
      if (binding.part === "root" && binding.state === "invalid")
        return "has-aria-invalid:border-border-danger"
      if (binding.part.endsWith("Icon") && !binding.state) {
        if (binding.property === "color")
          return binding.className.replace("[&_svg]:", "")
        return `size-${binding.token.replace("size-", "")}`
      }
      if (
        (binding.part === "decrement" || binding.part === "increment") &&
        (binding.property === "height" || binding.property === "width")
      )
        return binding.property === "height" ? "h-full" : "aspect-square"
      return binding.className
    }
    const missing = bindingsFor(counterSpec, { size: "md" })
      .filter((binding) => !part(binding.part).has(alias(binding)))
      .map(
        (binding) => `${binding.part}.${binding.property}: ${alias(binding)}`,
      )
    expect(missing).toEqual([])
  })

  test.each(sizes)("size=%s has its height token", (size) => {
    const { container } = mount(<Counter size={size} />)
    const root = classesOn(container.querySelector('[data-slot="counter"]'))
    const bindings = bindingsFor(counterSpec, { size }).filter(
      (item) => item.scope === `size=${size}` && item.part === "root",
    )
    expect(bindings.length).toBeGreaterThan(0)
    for (const binding of bindings) {
      expect(root, binding.className).toContain(binding.className)
    }
    const icon = container.querySelector('button[aria-label="Decrease"] svg')
    const tokens = bindingsFor(counterSpec, { size })
      .filter((item) => item.part === "decrementIcon" && !item.state)
      .map((item) => item.token)
    expect(tokens).toContain(size === "xl" ? "size-icon-lg" : "size-icon-md")
    expect(classesOn(icon)).toContain(
      size === "xl" ? "size-icon-lg" : "size-icon-md",
    )
  })
})
