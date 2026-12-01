// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { expectEscapeRestoresFocus, pressKey } from "./helpers/keyboard"
import spec from "../../../components/phone-input.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { AgentBridge, type AgentBridgeApi } from "@/registry/werewolf/lib/agent-bridge"
import { FLAGS } from "@/registry/werewolf/lib/flag-data"
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "@/registry/werewolf/ui/field"
import { PHONE_COUNTRIES, PhoneInput } from "@/registry/werewolf/ui/phone-input"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const phoneInputSpec = spec as ComponentSpec
type Size = "sm" | "md" | "lg" | "xl"
const sizes = phoneInputSpec.props.size.values as Size[]

const classesOn = (element: Element | null) => new Set((element?.getAttribute("class") ?? "").split(/\s+/).filter(Boolean))

describe("PhoneInput markup and countries", () => {
  test("every country in PHONE_COUNTRIES has a matching 4:3 flag in flag-data", () => {
    expect(PHONE_COUNTRIES.length).toBeGreaterThan(50)
    for (const country of PHONE_COUNTRIES) {
      const key = country.code.toLowerCase() as keyof typeof FLAGS
      expect(FLAGS[key], country.code).toBeTruthy()
      expect(country.dialCode).toMatch(/^\+\d+$/)
    }
  })

  test("renders unified field box, leading US trigger, and tel input without before: on <input>", () => {
    const out = renderToStaticMarkup(<PhoneInput aria-label="Phone number" placeholder="(415) 555-0192" />)
    expect(out).toContain('data-slot="phone-input"')
    expect(out).toContain('data-slot="phone-input-group"')
    expect(out).toContain('data-slot="phone-input-country"')
    expect(out).toContain('data-slot="phone-input-dial-code">+1</span>')
    expect(out).toContain('data-kind="flag" data-country="us"')
    expect(out).toMatch(/<input[^>]*data-slot="phone-input-input"[^>]*type="tel"[^>]*inputMode="tel"[^>]*autoComplete="tel-national"/)
    const inputClass = out.match(/<input[^>]*data-slot="phone-input-input"[^>]*class="([^"]*)"/)?.[1] ?? ""
    expect(inputClass).toContain("text-input")
    expect(inputClass).not.toContain("before:")
    const triggerClass = out.match(/<button[^>]*data-slot="phone-input-country"[^>]*class="([^"]*)"/)?.[1] ?? ""
    expect(triggerClass).toContain("before:min-h-(--size-target-min)")
    expect(triggerClass).toContain("border-e")
    expect(triggerClass).toContain("border-border")
  })

  test("accepts lowercase and uppercase country codes and submits full dial-prefixed number via hidden input", () => {
    const lower = renderToStaticMarkup(<PhoneInput aria-label="Phone" defaultCountry="vn" defaultValue="901 234 567" name="phone" />)
    expect(lower).toContain('data-country="vn"')
    expect(lower).toContain('>+84</span>')
    expect(lower).toContain('<input type="hidden" name="phone" value="+84901234567"/>')
    expect(lower).not.toMatch(/<input[^>]*data-slot="phone-input-input"[^>]*name=/)

    const empty = renderToStaticMarkup(<PhoneInput aria-label="Phone" defaultCountry="GB" name="phone" />)
    expect(empty).toContain('data-country="gb"')
    expect(empty).toContain('>+44</span>')
    expect(empty).toContain('<input type="hidden" name="phone" value=""/>')
  })
})

describe("PhoneInput interactions in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => {}
  })

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const trigger = () => container.querySelector<HTMLButtonElement>('[data-slot="phone-input-country"]')!
  const phoneInput = () => container.querySelector<HTMLInputElement>('[data-slot="phone-input-input"]')!
  const hiddenInput = () => container.querySelector<HTMLInputElement>('input[type="hidden"]')
  const content = () => document.querySelector<HTMLElement>('[data-slot="phone-input-content"]')
  const searchInput = () => document.querySelector<HTMLInputElement>('[data-slot="phone-input-search-input"]')!
  const options = () => [...document.querySelectorAll<HTMLLIElement>('[role="option"]')]

  const typeInto = async (input: HTMLInputElement, value: string) => {
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
      setter.call(input, value)
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
  }

  const click = async (element: HTMLElement) => {
    await act(async () => {
      element.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }))
      element.click()
    })
  }

  test("clicking the trigger opens the searchable country list and focuses the search input", async () => {
    await act(async () => root.render(<PhoneInput aria-label="Phone" />))
    expect(content()).toBeNull()
    expect(trigger().getAttribute("aria-expanded")).toBe("false")
    expect(trigger().getAttribute("aria-haspopup")).toBe("listbox")

    await click(trigger())
    expect(content()).not.toBeNull()
    expect(trigger().getAttribute("aria-expanded")).toBe("true")
    expect(document.activeElement).toBe(searchInput())
    expect(options().length).toBe(PHONE_COUNTRIES.length)
  })

  test("filters countries by name, ISO code and dial code, and shows emptyText when no country matches", async () => {
    await act(async () => root.render(<PhoneInput aria-label="Phone" labels={{ emptyText: "Nothing found." }} />))
    await click(trigger())

    await typeInto(searchInput(), "viet")
    expect(options().map((o) => o.textContent)).toEqual(["Vietnam+84"])

    await typeInto(searchInput(), "+81")
    expect(options().map((o) => o.textContent)).toEqual(["Japan+81"])

    await typeInto(searchInput(), "44")
    expect(options().some((o) => o.textContent?.includes("United Kingdom+44"))).toBe(true)

    await typeInto(searchInput(), "zzznomatch")
    expect(options()).toHaveLength(0)
    expect(document.querySelector('[data-slot="phone-input-empty"]')?.textContent).toBe("Nothing found.")
  })

  test("keyboard arrow navigation and Enter pick a country, update dial code and move focus to phone input", async () => {
    const onCountryChange = vi.fn()
    await act(async () =>
      root.render(
        <PhoneInput
          aria-label="Phone"
          countries={["US", "VN", "JP"]}
          defaultCountry="US"
          onCountryChange={onCountryChange}
          name="contact"
        />
      )
    )

    await click(trigger())
    expect(options().map((o) => o.textContent)).toEqual(["United States+1", "Vietnam+84", "Japan+81"])
    expect(searchInput().getAttribute("aria-activedescendant")).toBe(options()[0].id)

    await pressKey(searchInput(), "ArrowDown")
    expect(searchInput().getAttribute("aria-activedescendant")).toBe(options()[1].id)
    expect(options()[1].hasAttribute("data-highlighted")).toBe(true)

    await pressKey(searchInput(), "Enter")
    expect(onCountryChange).toHaveBeenCalledWith("VN")
    expect(content()).toBeNull()
    expect(trigger().textContent).toContain("+84")
    expect(document.activeElement).toBe(phoneInput())

    await typeInto(phoneInput(), "901234567")
    expect(hiddenInput()?.value).toBe("+84901234567")
  })

  test("Escape closes the country dropdown and returns focus to the trigger", async () => {
    await act(async () => root.render(<PhoneInput aria-label="Phone" />))
    await expectEscapeRestoresFocus(trigger(), () => click(trigger()), () => content())
  })

  test("clicking outside on the phone input closes the dropdown without stealing focus from the input", async () => {
    await act(async () => root.render(<PhoneInput aria-label="Phone" />))
    await click(trigger())
    expect(content()).not.toBeNull()

    await act(async () => {
      const PointerCtor = typeof PointerEvent === "function" ? PointerEvent : MouseEvent
      document.dispatchEvent(new PointerCtor("pointerdown", { bubbles: true }))
      phoneInput().focus()
    })
    expect(content()).toBeNull()
    expect(document.activeElement).toBe(phoneInput())
  })

  test("supports controlled and uncontrolled value and country", async () => {
    const onValueChange = vi.fn()
    const onCountryChange = vi.fn()

    function Controlled() {
      const [val, setVal] = React.useState("5550100")
      const [cty, setCty] = React.useState("US")
      return (
        <PhoneInput
          aria-label="Phone"
          value={val}
          onValueChange={(next) => {
            onValueChange(next)
            setVal(next)
          }}
          country={cty}
          onCountryChange={(next) => {
            onCountryChange(next)
            setCty(next)
          }}
        />
      )
    }

    await act(async () => root.render(<Controlled />))
    expect(phoneInput().value).toBe("5550100")
    expect(trigger().textContent).toContain("+1")

    await typeInto(phoneInput(), "4155550192")
    expect(onValueChange).toHaveBeenCalledWith("4155550192")
    expect(phoneInput().value).toBe("4155550192")

    await click(trigger())
    await typeInto(searchInput(), "Vietnam")
    await click(options()[0])
    expect(onCountryChange).toHaveBeenCalledWith("VN")
    expect(trigger().textContent).toContain("+84")
  })

  test("disabled and readOnly block editing and dropdown opening", async () => {
    await act(async () => root.render(<PhoneInput aria-label="Phone" disabled defaultValue="123" name="phone" />))
    expect(trigger().disabled).toBe(true)
    expect(phoneInput().disabled).toBe(true)
    expect(hiddenInput()?.disabled).toBe(true)
    await click(trigger())
    expect(content()).toBeNull()

    await act(async () => root.render(<PhoneInput aria-label="Phone" readOnly defaultValue="123" />))
    expect(phoneInput().readOnly).toBe(true)
    expect(container.querySelector('[data-slot="phone-input"]')?.hasAttribute("data-read-only")).toBe(true)
    expect(trigger().getAttribute("aria-disabled")).toBe("true")
    await click(trigger())
    expect(content()).toBeNull()
  })

  test("integrates with Field for label, required, disabled, invalid and aria-describedby", async () => {
    await act(async () =>
      root.render(
        <Field required invalid>
          <FieldLabel>Contact phone</FieldLabel>
          <FieldControl>
            <PhoneInput defaultCountry="US" />
          </FieldControl>
          <FieldDescription>For delivery updates.</FieldDescription>
          <FieldError>Enter a valid phone number.</FieldError>
        </Field>
      )
    )
    const label = container.querySelector("label")!
    const input = phoneInput()
    expect(label.htmlFor).toBe(input.id)
    expect(input.required).toBe(true)
    expect(input.getAttribute("aria-invalid")).toBe("true")
    const describedBy = input.getAttribute("aria-describedby") ?? ""
    expect(describedBy).toContain(container.querySelector('[data-slot="field-description"]')!.id)
    expect(describedBy).toContain(container.querySelector('[data-slot="field-error"]')!.id)
  })

  test("registers the phone input with AgentBridge via useAgentField", async () => {
    const onValueChange = vi.fn()
    await act(async () =>
      root.render(
        <AgentBridge allow={() => true}>
          <Field>
            <FieldLabel>Phone</FieldLabel>
            <FieldControl>
              <PhoneInput defaultCountry="VN" onValueChange={onValueChange} />
            </FieldControl>
          </Field>
        </AgentBridge>
      )
    )
    const bridge = (window as Window & { __werewolfAgentBridge?: AgentBridgeApi }).__werewolfAgentBridge!
    const snap = bridge.snapshot()
    expect(snap).toHaveLength(1)
    expect(snap[0]).toMatchObject({
      name: "Phone",
      kind: "input",
      actions: ["setValue", "clear"],
      state: { value: "", type: "tel", invalid: false },
    })

    await act(async () => {
      await bridge.invoke("Phone", "setValue", { value: "901234567" })
    })
    expect(onValueChange).toHaveBeenLastCalledWith("901234567")
    expect(phoneInput().value).toBe("901234567")

    await act(async () => {
      await bridge.invoke("Phone", "clear")
    })
    expect(onValueChange).toHaveBeenLastCalledWith("")
    expect(phoneInput().value).toBe("")
  })

  test("portals the country picker to document.body so overflow-hidden containers cannot clip or scroll-shift it", async () => {
    await act(async () =>
      root.render(
        <div className="overflow-hidden">
          <PhoneInput aria-label="Phone" />
        </div>
      )
    )
    await click(trigger())
    const layer = content()
    expect(layer).not.toBeNull()
    expect(layer!.parentElement).toBe(document.body)
    expect(container.contains(layer)).toBe(false)
    expect(layer!.style.position).toBe("fixed")
    expect(layer!.getAttribute("data-side")).toMatch(/^(top|bottom)$/)
  })
})

describe("PhoneInput matches components/phone-input.spec.json", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => {}
  })

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  test.each(sizes)("size=%s applies every bound token class verbatim", async (size) => {
    await act(async () => root.render(<PhoneInput aria-label="Phone" size={size} defaultCountry="US" placeholder="Phone" />))
    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-slot="phone-input-country"]')!.click()
    })
    // Trigger empty state render too so `empty` part classes can be inspected directly.
    await act(async () => {
      const search = document.querySelector<HTMLInputElement>('[data-slot="phone-input-search-input"]')!
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
      setter.call(search, "zzznomatch")
      search.dispatchEvent(new Event("input", { bubbles: true }))
    })
    const emptyClasses = classesOn(document.querySelector('[data-slot="phone-input-empty"]'))

    await act(async () => {
      const search = document.querySelector<HTMLInputElement>('[data-slot="phone-input-search-input"]')!
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
      setter.call(search, "United States")
      search.dispatchEvent(new Event("input", { bubbles: true }))
    })

    const byPart: Record<string, Set<string>> = {
      root: classesOn(container.querySelector('[data-slot="phone-input"]')),
      group: classesOn(container.querySelector('[data-slot="phone-input-group"]')),
      trigger: classesOn(container.querySelector('[data-slot="phone-input-country"]')),
      hitArea: classesOn(container.querySelector('[data-slot="phone-input-country"]')),
      input: classesOn(container.querySelector('[data-slot="phone-input-input"]')),
      placeholder: classesOn(container.querySelector('[data-slot="phone-input-input"]')),
      content: classesOn(document.querySelector('[data-slot="phone-input-content"]')),
      item: classesOn(document.querySelector('[data-slot="phone-input-option"]')),
      indicator: classesOn(document.querySelector('[data-slot="phone-input-indicator"]')),
      empty: emptyClasses,
    }

    const missing = bindingsFor(phoneInputSpec, { size })
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every example parses and renders with a visible label pointing at the phone input", () => {
    for (const example of phoneInputSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const inputTag = out.match(/<input\b[^>]*data-slot="phone-input-input"[^>]*>/)?.[0]
      const id = inputTag?.match(/\bid="([^"]+)"/)?.[1]
      expect(id, example.title).toBeTruthy()
      expect(out, example.title).toContain(`for="${id}"`)
    }
  })
})
