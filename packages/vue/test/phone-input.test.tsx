import { describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { flushPromises, mount } from "@vue/test-utils"

import * as RF from "@/registry/werewolf/ui/field"
import * as RP from "@/registry/werewolf/ui/phone-input"
import * as VF from "@/registry/werewolf/vue/ui/field"
import * as VP from "@/registry/werewolf/vue/ui/phone-input"
import { expectParity, shape, text } from "./helpers/parity"

// The trigger points at the list by id before the list is on the page; each framework makes up its own.
const IGNORE = /^(?:aria-controls|aria-activedescendant|style)$/

Element.prototype.scrollIntoView ||= () => {}

describe("PhoneInput", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`${size}`, async () => {
      await expectParity(
        <RP.PhoneInput size={size} defaultCountry="VN" placeholder="901 234 567" />,
        VP.PhoneInput,
        { size, defaultCountry: "VN", placeholder: "901 234 567" },
        {},
        { ignore: IGNORE },
      )
    })

  for (const state of ["invalid", "disabled", "readOnly", "required"] as const)
    test(state, async () => {
      await expectParity(
        <RP.PhoneInput defaultValue="123" name="phone" {...{ [state]: true }} />,
        VP.PhoneInput,
        { defaultValue: "123", name: "phone", [state]: true },
        {},
        { ignore: IGNORE },
      )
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
      VF.Field,
      { invalid: true },
      {
        default: () => [
          h(VF.FieldLabel, null, () => "Phone number"),
          h(VF.FieldControl, null, () => h(VP.PhoneInput, { defaultCountry: "th", countries: ["VN", "SG", "TH"] })),
          h(VF.FieldError, null, () => "Enter a valid phone number."),
        ],
      },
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
    const wrapper = mount(VP.PhoneInput, {
      attachTo: document.body,
      props: { defaultCountry: "VN", countries: ["VN", "SG", "TH", "JP"], "onUpdate:country": (code: string) => countries.push(code) },
    })
    document.querySelector<HTMLElement>("[data-slot=phone-input-country]")!.click()
    await flushPromises()
    expect({ parts: parts(), text: text(document.body.innerHTML) }).toEqual(reactOpen)
    expect(document.activeElement?.getAttribute("data-slot")).toBe("phone-input-search-input")
    const search = document.querySelector<HTMLInputElement>("[data-slot=phone-input-search-input]")!
    search.value = "+6"
    search.dispatchEvent(new Event("input", { bubbles: true }))
    await nextTick()
    expect({ parts: parts(), text: text(document.body.innerHTML) }).toEqual(reactSearch)

    search.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }))
    await nextTick()
    search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    await flushPromises()
    expect(countries).toEqual(["TH"])
    expect(document.querySelector("[data-slot=phone-input-dial-code]")!.textContent).toBe("+66")
    expect(document.activeElement?.getAttribute("data-slot")).toBe("phone-input-input")
    wrapper.unmount()
    document.body.innerHTML = ""
  })

  test("typing reports the number; the hidden input submits it with the dial code", async () => {
    const values: string[] = []
    const wrapper = mount(VP.PhoneInput, {
      attachTo: document.body,
      props: { defaultCountry: "US", name: "phone", "onUpdate:value": (next: string) => values.push(next) },
    })
    const field = wrapper.get<HTMLInputElement>("[data-slot=phone-input-input]")
    await field.setValue("(415) 555-0192")
    expect(values).toEqual(["(415) 555-0192"])
    expect(wrapper.get<HTMLInputElement>("input[type=hidden]").element.value).toBe("+14155550192")
    wrapper.unmount()
    document.body.innerHTML = ""
  })
})
