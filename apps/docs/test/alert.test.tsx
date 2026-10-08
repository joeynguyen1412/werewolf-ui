// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/alert.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Alert } from "@/registry/werewolf/ui/alert"
import { Link } from "@/registry/werewolf/ui/link"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
// JSON imports widen literals; the shared schema tests validate this local spec.
const alertSpec = spec as ComponentSpec
const variants = ["info", "success", "warning", "danger"] as const
// h-lh (one line of the current line height) is a CSS unit, not a token, so the unbound check skips it.
const TOKEN_UTILITY = /^(?!h-lh$)(?:[^\s:]+:)*(?:bg|text|border|rounded|h|p|px|py|pb|gap|font|duration|ease|shadow|backdrop-blur|scale|overlay)-|^(?:[^\s:]+:)*min-[hw]-\(--|^(?:[^\s:]+:)*(?:border|focus-ring)$/
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
function sectionFor(node: React.ReactElement): HTMLElement {
  const wrapper = document.createElement("div")
  wrapper.innerHTML = html(node)
  const section = wrapper.querySelector("section")
  if (!section) throw new Error("Expected an alert section")
  return section
}

describe("Alert markup", () => {
  test("static content is a named section without a live region", () => {
    const section = sectionFor(<Alert title="Workspace ready">Invite a teammate.</Alert>)
    const heading = section.querySelector("h3")
    expect(section.getAttribute("aria-labelledby")).toBe(heading?.id)
    expect(heading?.textContent).toBe("Workspace ready")
    expect(section.hasAttribute("role")).toBe(false)
    expect(section.hasAttribute("aria-live")).toBe(false)
    expect(section.getAttribute("data-variant")).toBe("info")
    expect(section.querySelector('[data-slot="alert-body"]')?.textContent).toBe("Invite a teammate.")
    expect(section.querySelector("button")).toBeNull()
  })

  test("explicit accessible names and dynamic roles pass through", () => {
    const named = sectionFor(<Alert title="Saved" aria-label="Project settings" role="status" />)
    expect(named.getAttribute("aria-label")).toBe("Project settings")
    expect(named.hasAttribute("aria-labelledby")).toBe(false)
    expect(named.getAttribute("role")).toBe("status")
    const referenced = sectionFor(<Alert title="Failed" aria-labelledby="error-heading" role="alert" />)
    expect(referenced.getAttribute("aria-labelledby")).toBe("error-heading")
    expect(referenced.getAttribute("role")).toBe("alert")
  })

  test("variant icons are decorative, replaceable and optional", () => {
    for (const variant of variants) {
      const section = sectionFor(<Alert variant={variant} title="Update" />)
      expect(section.querySelector('[data-slot="alert-icon"]')?.getAttribute("aria-hidden")).toBe("true")
      expect(section.querySelector("svg")?.getAttribute("width")).toBe("16")
    }
    const custom = sectionFor(<Alert title="Custom" icon={<span>i</span>} />)
    expect(custom.querySelector('[data-slot="alert-icon"]')?.textContent).toBe("i")
    expect(custom.querySelector("svg")).toBeNull()
    expect(sectionFor(<Alert title="Text only" icon={null} />).querySelector('[data-slot="alert-icon"]')).toBeNull()
  })

  test("only the icon takes the status color; it sits in a box one line tall, level with the first line", () => {
    for (const variant of variants) {
      const section = sectionFor(<Alert variant={variant} title="Update">Body</Alert>)
      const icon = section.querySelector('[data-slot="alert-icon"]')!
      expect([...icon.classList]).toEqual(expect.arrayContaining(["flex", "h-lh", "items-center", `[&_svg]:text-text-${variant}`]))
      expect(section.classList.contains("text-text-primary")).toBe(true)
      for (const element of [section, ...section.querySelectorAll('[data-slot="alert-title"], [data-slot="alert-body"]')])
        expect([...element.classList].filter((c) => c.startsWith(`text-text-${variant}`)), element.getAttribute("data-slot") ?? "root").toEqual([])
    }
  })

  test("actions and native attributes remain caller supplied", () => {
    const section = sectionFor(<Alert title="Storage" id="storage" className="rounded-full" action={<a href="#storage">Manage</a>} />)
    expect(section.id).toBe("storage")
    expect(section.classList.contains("rounded-full")).toBe(true)
    expect(section.classList.contains("rounded-container")).toBe(false)
    expect(section.querySelector('[data-slot="alert-actions"] a')?.getAttribute("href")).toBe("#storage")
    expect(section.querySelector('[data-slot="alert-body"]')).toBeNull()
  })
})

let container: HTMLDivElement
let root: Root
beforeEach(() => {
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe("Alert dismissal", () => {
  test("activation calls the owner once without hiding itself or submitting a form", () => {
    const dismiss = vi.fn()
    const sectionRef = React.createRef<HTMLElement>()
    act(() => root.render(<form><Alert title="Saved" ref={sectionRef} dismissible dismissLabel="Dismiss saved message" onDismiss={dismiss} /></form>))
    const close = container.querySelector("button")
    if (!close) throw new Error("Expected dismissal button")
    expect(close.getAttribute("type")).toBe("button")
    expect(close.getAttribute("aria-label")).toBe("Dismiss saved message")
    expect(sectionRef.current).toBe(container.querySelector("section"))
    act(() => close.click())
    expect(dismiss).toHaveBeenCalledTimes(1)
    expect(container.querySelector("section")).not.toBeNull()
    expect(close.classList.contains("focus-visible:focus-ring")).toBe(true)
    expect(close.classList.contains("before:min-h-(--size-target-min)")).toBe(true)
    expect(close.classList.contains("before:min-w-(--size-target-min)")).toBe(true)
  })

  test("the parent can remove the dismissed banner", () => {
    function OwnedAlert() {
      const [visible, setVisible] = React.useState(true)
      return visible ? <Alert title="Saved" dismissible dismissLabel="Dismiss update" onDismiss={() => setVisible(false)} /> : null
    }
    act(() => root.render(<OwnedAlert />))
    const close = container.querySelector("button")
    if (!close) throw new Error("Expected dismissal button")
    act(() => close.click())
    expect(container.querySelector("section")).toBeNull()
  })
})

describe("Alert spec", () => {
  test.each(variants)("variant=%s applies every bound token on its part", (variant) => {
    const section = sectionFor(<Alert title="Update" variant={variant} dismissible dismissLabel="Dismiss update" onDismiss={() => {}}>Body</Alert>)
    for (const binding of bindingsFor(alertSpec, { variant })) {
      const slot = binding.part === "hitArea" ? "close" : binding.part
      const part = binding.part === "root" ? section : section.querySelector(`[data-slot="alert-${slot}"]`)
      // Actions are optional, so include them in a separate render for their bindings.
      const action = sectionFor(<Alert title="Update" action={<a href="#next">Next</a>} />).querySelector('[data-slot="alert-actions"]')
      const element = binding.part === "actions" ? action : part
      expect(element?.classList.contains(binding.className), `${binding.part}.${binding.property}`).toBe(true)
    }
  })

  test.each(variants)("variant=%s has no unbound token class", (variant) => {
    const section = sectionFor(<Alert title="Update" variant={variant} action={<span>Next</span>} dismissible dismissLabel="Dismiss update" onDismiss={() => {}}>Body</Alert>)
    const bound = new Set(bindingsFor(alertSpec, { variant }).map((binding) => binding.className))
    const elements = [section, ...section.querySelectorAll('[data-slot^="alert-"]')]
    const unbound = elements.flatMap((element) => [...element.classList]).filter((className) => TOKEN_UTILITY.test(className) && !bound.has(className))
    expect(unbound).toEqual([])
  })

  test("examples run in the supported JSX subset", () => {
    for (const example of alertSpec.examples) {
      const out = html(<>{renderJsx(parseJsx(example.code), { components: { Alert, Link }, values: { dismissAlert: () => {} } })}</>)
      expect(out).toContain('data-slot="alert"')
    }
  })
})

export function AlertDismissalTypeCoverage() {
  return <>
    {/* @ts-expect-error dismissible alerts require an accessible dismissal label */}
    <Alert title="Saved" dismissible onDismiss={() => {}} />
    {/* @ts-expect-error dismissible alerts require an owner callback */}
    <Alert title="Saved" dismissible dismissLabel="Dismiss saved message" />
    {/* @ts-expect-error the title is required */}
    <Alert />
    <Alert title="Saved" dismissible dismissLabel="Dismiss saved message" onDismiss={() => {}} />
  </>
}
