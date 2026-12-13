// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/stepper.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Stepper,
  stepperActionClassName,
  stepperConnectorClassName,
  stepperContentClassNames,
  stepperContentGapClassNames,
  stepperDescriptionClassName,
  stepperDescriptionSizeClassNames,
  stepperIconClassNames,
  stepperIndicatorClassNames,
  stepperIndicatorSizeClassNames,
  stepperLabelClassNames,
  stepperLabelSizeClassNames,
  stepperRootClassName,
  stepperRootOrientationClassNames,
  stepperStepClassNames,
  stepperStepSpacingClassNames,
} from "@/registry/werewolf/ui/stepper"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const stepperSpec = spec as ComponentSpec
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = html(node)
  return container
}
const classes = (element: Element | null | undefined) => [...(element?.classList ?? [])]
const steps = [
  { id: "cart", label: "Cart" },
  {
    id: "shipping",
    label: "Shipping",
    description: "Address and delivery",
    status: "error" as const,
  },
  { id: "payment", label: "Payment" },
  { id: "review", label: "Review" },
]

describe("Stepper", () => {
  test("requires a back handler when current is not the first step", () => {
    const firstStep = <Stepper steps={steps} current={0} />
    const laterStep = <Stepper steps={steps} current={1} onStepSelect={() => {}} />
    // @ts-expect-error a flow with earlier steps must provide a way back
    const missingHandler = <Stepper steps={steps} current={1} />
    expect(firstStep).toBeTruthy()
    expect(laterStep).toBeTruthy()
    expect(missingHandler).toBeTruthy()
  })

  test("renders an ordered flow with accessible status, current step, and decorative connectors", () => {
    const out = html(<Stepper steps={steps} current={2} onStepSelect={() => {}} />)
    expect(out).toMatch(/^<ol data-slot="stepper"[^>]*>/)
    expect(out).toContain('<li data-slot="stepper-step" data-completed="true"')
    expect(out).toContain('aria-current="step"')
    expect(out).toContain('data-current="true"')
    expect(out).toContain('data-error="true"')
    expect(out).toContain('>Cart<span class="sr-only">, completed, go back to this step</span>')
    expect(out).toContain("Address and delivery")
    expect(out).toContain("has an error")
    expect(out).toContain("current step")
    expect(out).toContain("not reached")
    expect(out).toMatch(/data-slot="stepper-connector"[^>]*aria-hidden="true"/)
    expect(out).toMatch(/data-slot="stepper-indicator"[^>]*aria-hidden="true"/)
  })

  test("only completed steps are buttons and activating one selects its index", async () => {
    const selected: number[] = []
    let container: HTMLDivElement
    let root: Root
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    try {
      await act(async () => root.render(<Stepper steps={steps} current={2} onStepSelect={(index) => selected.push(index)} />))
      expect(container.querySelectorAll("button")).toHaveLength(1)
      const button = container.querySelector("button")!
      expect(button.hasAttribute("aria-label")).toBe(false)
      expect(button.textContent).toBe("Cart, completed, go back to this step")
      expect(button.querySelector("div")).toBeNull()
      await act(async () => container.querySelector("button")?.click())
      expect(selected).toEqual([0])
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })

  test("uses custom step icons for number states, while completion and error keep their semantic icons", () => {
    const custom = <span data-step-icon>account</span>
    const out = html(
      <Stepper
        steps={[
          { id: "one", label: "One" },
          { id: "two", label: "Two", icon: custom, status: "error" },
          { id: "three", label: "Three", icon: custom },
        ]}
        current={1}
        onStepSelect={() => {}}
      />
    )
    expect(out.match(/data-step-icon/g)).toHaveLength(1)
    expect(out).toContain('data-slot="stepper-indicator"')
    expect(out).toContain('data-error="true"')
    expect(out.match(/<svg /g)).toHaveLength(2)
    expect(out).toContain("account")
  })

  test("indicators are filled circles with no outline in every state", () => {
    for (const className of Object.values(stepperIndicatorClassNames)) {
      expect(className).toContain("rounded-full")
      expect(className.split(/\s+/).filter((c) => /(^|:)border(-|$)/.test(c))).toEqual([])
    }
    const container = dom(<Stepper steps={steps} current={2} onStepSelect={() => {}} />)
    const [completed, error, current, upcoming] = container.querySelectorAll('[data-slot="stepper-indicator"]')
    expect(classes(completed)).toContain("in-data-completed:bg-accent")
    expect(classes(error)).toContain("in-data-error:bg-background-danger")
    expect(classes(current)).toContain("in-data-current:bg-accent")
    expect(classes(upcoming)).toContain("bg-background-gray")
    // An error on the current step stays an error: its classes never include the current or completed fill.
    const errorNow = dom(<Stepper steps={steps} current={1} onStepSelect={() => {}} />).querySelectorAll(
      '[data-slot="stepper-indicator"]'
    )[1]
    expect(classes(errorNow).some((c) => c.startsWith("in-data-current:") || c.startsWith("in-data-completed:"))).toBe(false)
  })

  test.each([
    ["sm", "size-6", "text-sm", "text-xs", 12],
    ["md", "size-8", "text-md", "text-sm", 16],
    ["lg", "size-10", "text-lg", "text-md", 20],
  ] as const)("size %s sets the indicator, its icons and the text", (size, indicatorSize, labelSize, descriptionSize, iconSize) => {
    const custom = <svg data-step-icon width={32} height={32} />
    const container = dom(
      <Stepper
        size={size}
        steps={[
          { id: "one", label: "One" },
          { id: "two", label: "Two", description: "Details" },
          { id: "three", label: "Three", icon: custom },
        ]}
        current={1}
        onStepSelect={() => {}}
      />
    )
    for (const indicator of container.querySelectorAll('[data-slot="stepper-indicator"]'))
      expect(classes(indicator)).toContain(indicatorSize)
    expect(classes(container.querySelector('[data-slot="stepper-label"]'))).toContain(labelSize)
    expect(classes(container.querySelector('[data-slot="stepper-description"]'))).toContain(descriptionSize)
    // The check is drawn at the icon size, and the indicator resizes a step's own icon to match.
    const check = container.querySelector('[data-slot="stepper-indicator"] svg')!
    expect(check.getAttribute("width")).toBe(String(iconSize))
    expect(classes(container.querySelector("[data-step-icon]")?.parentElement)).toContain(`[&_svg]:size-icon-${{ 12: "sm", 16: "md", 20: "lg" }[iconSize]}`)
  })

  test("defaults to size md", () => {
    const container = dom(<Stepper steps={steps} current={0} />)
    expect(classes(container.querySelector('[data-slot="stepper-indicator"]'))).toContain("size-8")
  })

  test("horizontal steps are equal columns with centered labels that wrap instead of overlapping", () => {
    const container = dom(<Stepper steps={steps} current={2} onStepSelect={() => {}} />)
    const list = container.querySelector("ol")!
    expect(list.classList.contains("w-full")).toBe(true)
    for (const item of container.querySelectorAll('[data-slot="stepper-step"]')) {
      expect(item.classList.contains("flex-1")).toBe(true)
      // min-content keeps whole words: equal columns until the longest word needs more room, never a mid-word break.
      expect(item.classList.contains("min-w-min")).toBe(true)
      expect(classes(item.firstElementChild)).toContain("text-center")
    }
    for (const label of container.querySelectorAll('[data-slot="stepper-label"], [data-slot="stepper-description"]')) {
      for (const name of ["max-w-full", "wrap-break-word"]) expect(label.classList.contains(name), name).toBe(true)
    }
  })

  test("horizontal connectors join neighbouring indicators and sit outside the back button", () => {
    const container = dom(<Stepper steps={steps} current={2} onStepSelect={() => {}} />)
    const items = [...container.querySelectorAll('[data-slot="stepper-step"]')]
    const connectors = (item: Element) => [...item.querySelectorAll(':scope > [data-slot="stepper-connector"]')]
    // The first step has no line before it and the last none after it; the others draw a half on each side.
    expect(items.map((item) => connectors(item).length)).toEqual([1, 2, 2, 1])
    expect(container.querySelector('[data-slot="stepper-back-button"] [data-slot="stepper-connector"]')).toBeNull()
    // Cart is complete, so both halves of the line from Cart to Shipping are accent; the line from the error step is not.
    expect(classes(connectors(items[0])[0])).toContain("in-data-completed:bg-accent")
    expect(classes(connectors(items[1])[0])).toContain("bg-accent")
    expect(classes(connectors(items[2])[0])).not.toContain("bg-accent")
    for (const connector of container.querySelectorAll('[data-slot="stepper-connector"]')) {
      expect(classes(connector)).toEqual(expect.arrayContaining(["absolute", "top-4", "h-0.5"]))
    }
  })

  test("the two halves of a horizontal line meet square, so the line shows no joint", () => {
    for (const size of ["sm", "md", "lg"] as const) {
      const container = dom(<Stepper steps={steps} current={2} size={size} onStepSelect={() => {}} />)
      const items = [...container.querySelectorAll('[data-slot="stepper-step"]')]
      for (const [index, item] of items.entries()) {
        const [first, second] = [...item.querySelectorAll(':scope > [data-slot="stepper-connector"]')]
        const before = index > 0 ? first : undefined
        const after = index > 0 ? second : first
        // The end at the indicator stays round; the end at the shared edge is square.
        if (before) expect(classes(before)).toContain("rounded-s-none")
        if (after) expect(classes(after)).toContain("rounded-e-none")
      }
      // The gray cover keeps its line's shape instead of rounding the square end back.
      for (const cover of container.querySelectorAll('[data-slot="stepper-connector-cover"]')) {
        expect(classes(cover)).toContain("rounded-[inherit]")
        expect(classes(cover)).not.toContain("rounded-full")
      }
    }
  })

  test("the accent runs along a connector in the direction of travel and a new mark fades in", () => {
    const container = dom(<Stepper steps={steps} current={2} onStepSelect={() => {}} />)
    const items = [...container.querySelectorAll('[data-slot="stepper-step"]')]
    const connectors = (item: Element) => [...item.querySelectorAll<HTMLElement>(':scope > [data-slot="stepper-connector"]')]
    // Step 0 is complete, so the line from it to step 1 is filled on both halves; step 1 (error) leaves the next line empty.
    expect(connectors(items[0]).map((c) => c.hasAttribute("data-filled"))).toEqual([true])
    expect(connectors(items[1]).map((c) => c.hasAttribute("data-filled"))).toEqual([true, false])
    expect(connectors(items[2]).map((c) => c.hasAttribute("data-filled"))).toEqual([false, false])
    const after = connectors(items[0])[0].querySelector('[data-slot="stepper-connector-cover"]')!
    const before = connectors(items[1])[0].querySelector('[data-slot="stepper-connector-cover"]')!
    expect(classes(after)).toEqual(
      expect.arrayContaining(["bg-background-gray", "motion-safe:transition-[scale]", "duration-seat", "ease-seat", "origin-right", "rtl:origin-left", "in-data-filled:scale-x-0"])
    )
    // The half after a step fills first and empties last.
    expect(classes(after)).toEqual(expect.arrayContaining(["delay-(--duration-seat)", "in-data-filled:delay-0"]))
    expect(classes(before)).toContain("in-data-filled:delay-(--duration-seat)")
    expect(classes(container.querySelector('[data-slot="stepper-indicator"] svg'))).toEqual(expect.arrayContaining(["transition-opacity", "starting:opacity-0"]))
    const vertical = dom(<Stepper steps={steps} current={2} orientation="vertical" onStepSelect={() => {}} />)
    expect(classes(vertical.querySelector('[data-slot="stepper-connector-cover"]'))).toEqual(expect.arrayContaining(["origin-bottom", "in-data-filled:scale-y-0"]))
  })

  test("vertical labels sit beside the indicator and the connector runs from its center to the next step", () => {
    const container = dom(<Stepper steps={steps} current={2} orientation="vertical" onStepSelect={() => {}} />)
    const items = [...container.querySelectorAll('[data-slot="stepper-step"]')]
    expect(classes(container.querySelector('[data-slot="stepper-label"]'))).toEqual(
      expect.arrayContaining(["flex", "items-center", "min-h-8"])
    )
    expect(container.querySelector('[data-slot="stepper-label"]')?.classList.contains("text-center")).toBe(false)
    // Space under every step but the last, for the connector to run through.
    expect(items.map((item) => item.classList.contains("pb-2xl"))).toEqual([true, true, true, false])
    expect(items.map((item) => item.querySelectorAll(':scope > [data-slot="stepper-connector"]').length)).toEqual([1, 1, 1, 0])
    // md: a 32px indicator, so the line's center is 16px in and it starts 8px under the indicator.
    expect(classes(items[0].querySelector('[data-slot="stepper-connector"]'))).toEqual(
      expect.arrayContaining(["absolute", "w-0.5", "start-4", "top-10", "bottom-sm", "-translate-x-1/2", "rtl:translate-x-1/2"])
    )
  })

  test("supports vertical layout and custom status labels", () => {
    const out = html(
      <Stepper
        steps={steps}
        current={2}
        orientation="vertical"
        onStepSelect={() => {}}
        statusLabels={{
          completed: "đã xong",
          current: "bước hiện tại",
          upcoming: "chưa đến",
          error: "có lỗi",
          goBack: "quay lại bước này",
        }}
      />
    )
    expect(out).toContain("flex-col")
    expect(out).toContain("bước hiện tại")
    expect(out).toContain("có lỗi")
    expect(out).toContain("quay lại bước này")
    expect(out).not.toContain("aria-label")
    expect(out).not.toMatch(/\b(left|right)-|\b(ml|mr|pl|pr)-/)
  })

  test("hover and press shade the indicator of a completed step, not a box around its label", () => {
    expect(stepperActionClassName).toContain("hover:*:data-[slot=stepper-indicator]:overlay-hover-on-accent")
    expect(stepperActionClassName).toContain("active:*:data-[slot=stepper-indicator]:overlay-pressed-on-accent")
    expect(stepperActionClassName).not.toMatch(/(^|\s)hover:overlay-/)
    const container = dom(<Stepper steps={steps} current={2} onStepSelect={() => {}} />)
    const button = container.querySelector('[data-slot="stepper-back-button"]')!
    expect(button.firstElementChild?.getAttribute("data-slot")).toBe("stepper-indicator")
  })

  test("rejects an empty flow and an out-of-range current index", () => {
    expect(() => html(<Stepper steps={[]} current={0} />)).toThrow("Stepper requires at least one step")
    expect(() => html(<Stepper steps={steps} current={4} onStepSelect={() => {}} />)).toThrow("Stepper current must be an index in steps")
  })
})

describe("Stepper matches components/stepper.spec.json", () => {
  test("every bound token appears on its declared part", () => {
    const split = (...values: string[]) => new Set(values.join(" ").split(/\s+/))
    const byPart: Record<string, Set<string>> = {
      root: split(stepperRootClassName, ...Object.values(stepperRootOrientationClassNames)),
      step: split(
        stepperActionClassName,
        ...Object.values(stepperStepClassNames),
        ...Object.values(stepperStepSpacingClassNames),
        ...Object.values(stepperContentClassNames),
        ...Object.values(stepperContentGapClassNames).flatMap((bySize) => Object.values(bySize))
      ),
      stepIndicator: split(stepperActionClassName),
      indicator: split(...Object.values(stepperIndicatorClassNames), ...Object.values(stepperIndicatorSizeClassNames)),
      icon: split(...Object.values(stepperIconClassNames)),
      label: split(...Object.values(stepperLabelClassNames), ...Object.values(stepperLabelSizeClassNames)),
      description: split(stepperDescriptionClassName, ...Object.values(stepperDescriptionSizeClassNames)),
      connector: split(stepperConnectorClassName),
    }
    const nativeOnlyParts = new Set([
      "row",
      "column",
      "horizontalStep",
      "verticalStep",
      "horizontalRail",
      "rail",
      "horizontalBody",
      "body",
      "labelRow",
      "beforeConnector",
      "afterConnector",
      "indicatorText",
    ])
    const bindings = ["horizontal", "vertical"].flatMap((orientation) =>
      ["sm", "md", "lg"].flatMap((size) => bindingsFor(stepperSpec, { orientation, size }))
    )
    const missing = bindings
      .filter((binding) => !nativeOnlyParts.has(binding.part) && !byPart[binding.part]?.has(binding.className))
      .map((binding) => `${binding.scope} ${binding.part}.${binding.property} = ${binding.token} (expected class ${binding.className})`)
    expect(missing).toEqual([])
  })

  test("every example renders with its step data and callbacks", () => {
    for (const example of stepperSpec.examples) {
      const out = renderToStaticMarkup(
        <>
          {renderJsx(parseJsx(example.code), {
            components: scopeComponents,
            values: exampleHandlers,
          })}
        </>
      )
      expect(out, example.title).toContain('data-slot="stepper"')
      expect(out, example.title).toContain("stepper-step")
    }
  })

  test("the preview code declares the sample flow, its icons and the back handler it uses", () => {
    const defaults = defaultValues(controlsFor(stepperSpec))
    const plain = previewCode(previewTree(stepperSpec, defaults))
    expect(plain).toContain("const checkoutSteps = [")
    expect(plain).toContain("const goToStep = (index: number) =>")
    expect(plain).toContain("steps={checkoutSteps}")
    const withIcons = previewCode(
      previewTree(stepperSpec, {
        ...defaults,
        icons: true,
        descriptions: true,
        size: "lg",
      })
    )
    expect(withIcons).toContain('import { IconCreditCard, IconReceipt, IconShoppingCart, IconTruck } from "@tabler/icons-react"')
    expect(withIcons).toContain('{ id: "cart", label: "Cart", description: "2 items", icon: <IconShoppingCart size={16} /> },')
    expect(withIcons).toContain('<Stepper size="lg" steps={detailedIconSteps}')
  })
})
