// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/stepper.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Stepper,
  stepperConnectorClassName,
  stepperDescriptionClassName,
  stepperIndicatorClassNames,
  stepperLabelClassNames,
  stepperRootClassName,
  stepperRootOrientationClassNames,
  stepperActionClassName,
  stepperStepClassNames,
} from "@/registry/werewolf/ui/stepper"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const stepperSpec = spec as ComponentSpec
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const steps = [
  { id: "cart", label: "Cart" },
  { id: "shipping", label: "Shipping", description: "Address and delivery", status: "error" as const },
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
    expect(out).toContain(">Cart<span class=\"sr-only\">, completed, go back to this step</span>")
    expect(out).toContain("Address and delivery")
    expect(out).toContain("has an error")
    expect(out).toContain("current step")
    expect(out).toContain("not reached")
    expect(out).toMatch(/data-slot="stepper-connector"[^>]*aria-hidden="true"/)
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
        steps={[{ id: "one", label: "One" }, { id: "two", label: "Two", icon: custom, status: "error" }, { id: "three", label: "Three", icon: custom }]}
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

  test("horizontal steps are equal columns with centered labels that wrap instead of overlapping", () => {
    const container = document.createElement("div")
    container.innerHTML = html(<Stepper steps={steps} current={2} onStepSelect={() => {}} />)
    const list = container.querySelector("ol")!
    expect(list.classList.contains("w-full")).toBe(true)
    for (const item of container.querySelectorAll('[data-slot="stepper-step"]')) {
      expect(item.classList.contains("flex-1")).toBe(true)
      // min-content keeps whole words: equal columns until the longest word needs more room, never a mid-word break.
      expect(item.classList.contains("min-w-min")).toBe(true)
    }
    for (const label of container.querySelectorAll('[data-slot="stepper-label"], [data-slot="stepper-description"]')) {
      for (const name of ["w-full", "min-w-0", "text-center", "wrap-break-word"]) expect(label.classList.contains(name), name).toBe(true)
    }
    const vertical = document.createElement("div")
    vertical.innerHTML = html(<Stepper steps={steps} current={2} orientation="vertical" onStepSelect={() => {}} />)
    expect(vertical.querySelector('[data-slot="stepper-label"]')?.classList.contains("text-center")).toBe(false)
    // The completed step's button must not become the connector's containing block, or its line stops short.
    const backButton = vertical.querySelector('[data-slot="stepper-back-button"]')!
    expect(backButton.classList.contains("static")).toBe(true)
    expect(backButton.classList.contains("relative")).toBe(false)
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
    expect(out).toContain("start-sm")
    expect(out).toContain("rtl:translate-x-1/2")
    expect(out).not.toMatch(/\b(left|right)-|\b(ml|mr|pl|pr)-/)
  })

  test("rejects an empty flow and an out-of-range current index", () => {
    expect(() => html(<Stepper steps={[]} current={0} />)).toThrow("Stepper requires at least one step")
    expect(() => html(<Stepper steps={steps} current={4} onStepSelect={() => {}} />)).toThrow("Stepper current must be an index in steps")
  })
})

describe("Stepper matches components/stepper.spec.json", () => {
  test("every bound token appears on its declared part", () => {
    const byPart: Record<string, Set<string>> = {
      root: new Set([stepperRootClassName, ...Object.values(stepperRootOrientationClassNames)].join(" ").split(/\s+/)),
      step: new Set([stepperActionClassName, ...Object.values(stepperStepClassNames)].join(" ").split(/\s+/)),
      indicator: new Set(Object.values(stepperIndicatorClassNames).join(" ").split(/\s+/)),
      label: new Set(Object.values(stepperLabelClassNames).join(" ").split(/\s+/)),
      description: new Set(stepperDescriptionClassName.split(/\s+/)),
      connector: new Set(stepperConnectorClassName.split(/\s+/)),
    }
    const bindings = [
      ...bindingsFor(stepperSpec, { orientation: "horizontal" }),
      ...bindingsFor(stepperSpec, { orientation: "vertical" }),
    ]
    const missing = bindings
      .filter((binding) => !byPart[binding.part]?.has(binding.className))
      .map((binding) => `${binding.scope} ${binding.part}.${binding.property} = ${binding.token} (expected class ${binding.className})`)
    expect(missing).toEqual([])
  })

  test("every example renders with its step data and callbacks", () => {
    for (const example of stepperSpec.examples) {
      const out = renderToStaticMarkup(
        <>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>
      )
      expect(out, example.title).toContain('data-slot="stepper"')
      expect(out, example.title).toContain("stepper-step")
    }
  })
})
