import { describe, expect, test } from "vitest"
import { flushSync, tick } from "svelte"

import * as RF from "@/registry/werewolf/ui/field"
import * as RP from "@/registry/werewolf/ui/phone-input"
import { expectParity, mountSvelte, shape, sv, text, ui } from "./helpers/parity"

// The trigger points at the list by id before the list is on the page; each framework makes up its own.
const IGNORE = /^(?:aria-controls|aria-activedescendant|style)$/

Element.prototype.scrollIntoView ||= () => {}

const imports = [ui("phone-input", "PhoneInput"), ui("field", "Field", "FieldLabel", "FieldControl", "FieldError")]
const settle = async () => {
  flushSync()
  await tick()
  await new Promise((resolve) => setTimeout(resolve, 0))
  flushSync()
}

describe("PhoneInput", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`${size}`, async () => {
      await expectParity(
        <RP.PhoneInput size={size} defaultCountry="VN" placeholder="901 234 567" />,
        sv(imports, `<PhoneInput size="${size}" defaultCountry="VN" placeholder="901 234 567" />`),
        { ignore: IGNORE },
      )
    })

  for (const state of ["invalid", "disabled", "readOnly", "required"] as const)
    test(state, async () => {
      await expectParity(<RP.PhoneInput defaultValue="123" name="phone" {...{ [state]: true }} />, sv(imports, `<PhoneInput defaultValue="123" name="phone" ${state} />`), {
        ignore: IGNORE,
      })
    })

  test("in a Field, with an allowlist and an error", async () => {
    await expectParity(
      <RF.Field invalid>
        <RF.FieldLabel>Phone number</RF.FieldLabel>
        <RF.FieldControl>
          <RP.PhoneInput defaultCountry="th" countries={["VN", "SG", "TH"]} />
        </RF.FieldControl>
        <RF.FieldError>Enter a valid phone number.</RF.FieldError>
      </RF.Field>,
      sv(
        imports,
        `<Field invalid><FieldLabel>Phone number</FieldLabel><FieldControl>{#snippet child({ props })}<PhoneInput {...props} defaultCountry="th" countries={["VN", "SG", "TH"]} />{/snippet}</FieldControl><FieldError>Enter a valid phone number.</FieldError></Field>`,
      ),
      { ignore: IGNORE },
    )
  })

  test("the open list matches React's, and a search narrows it", async () => {
    const { act } = await import("react")
    const { createRoot } = await import("react-dom/client")
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    const ignore = new RegExp(`${IGNORE.source}|^(?:id)$`)
    const parts = () => shape(document.body.innerHTML, { ignore })

    const host = document.createElement("div")
    document.body.append(host)
    const root = createRoot(host)
    await act(async () => root.render(<RP.PhoneInput defaultCountry="VN" countries={["VN", "SG", "TH", "JP"]} />))
    await act(async () => document.querySelector<HTMLElement>("[data-slot=phone-input-country]")!.click())
    const reactOpen = { parts: parts(), text: text(document.body.innerHTML) }
    await act(async () => {
      const search = document.querySelector<HTMLInputElement>("[data-slot=phone-input-search-input]")!
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
      setter.call(search, "+6")
      search.dispatchEvent(new Event("input", { bubbles: true }))
    })
    const reactSearch = { parts: parts(), text: text(document.body.innerHTML) }
    await act(async () => root.unmount())
    document.body.innerHTML = ""

    const countries: string[] = []
    const { destroy } = await mountSvelte(
      sv(imports, `<PhoneInput defaultCountry="VN" countries={["VN", "SG", "TH", "JP"]} onCountryChange={(code) => p.countries.push(code)} />`, `let p = $props()`),
      { countries },
    )
    document.querySelector<HTMLElement>("[data-slot=phone-input-country]")!.click()
    await settle()
    expect({ parts: parts(), text: text(document.body.innerHTML) }).toEqual(reactOpen)
    expect(document.activeElement?.getAttribute("data-slot")).toBe("phone-input-search-input")
    const search = document.querySelector<HTMLInputElement>("[data-slot=phone-input-search-input]")!
    search.value = "+6"
    search.dispatchEvent(new Event("input", { bubbles: true }))
    flushSync()
    expect({ parts: parts(), text: text(document.body.innerHTML) }).toEqual(reactSearch)

    search.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }))
    flushSync()
    search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    await settle()
    expect(countries).toEqual(["TH"])
    expect(document.querySelector("[data-slot=phone-input-dial-code]")!.textContent).toBe("+66")
    expect(document.activeElement?.getAttribute("data-slot")).toBe("phone-input-input")
    destroy()
    document.body.innerHTML = ""
  })

  test("typing reports the number; the hidden input submits it with the dial code", async () => {
    const values: string[] = []
    const { host, destroy } = await mountSvelte(sv(imports, `<PhoneInput defaultCountry="US" name="phone" onValueChange={(next) => p.values.push(next)} />`, `let p = $props()`), { values })
    const field = host.querySelector<HTMLInputElement>("[data-slot=phone-input-input]")!
    field.value = "(415) 555-0192"
    field.dispatchEvent(new Event("input", { bubbles: true }))
    flushSync()
    expect(values).toEqual(["(415) 555-0192"])
    expect(host.querySelector<HTMLInputElement>("input[type=hidden]")!.value).toBe("+14155550192")
    destroy()
  })
})
