import { describe, expect, test } from "vitest"
import { h } from "vue"
import { mount } from "@vue/test-utils"

import { Combobox as RCombobox, ComboboxGroup as RGroup, ComboboxItem as RItem } from "@/registry/werewolf/ui/combobox"
import { Combobox as VCombobox, ComboboxGroup as VGroup, ComboboxItem as VItem } from "@/registry/werewolf/vue/ui/combobox"
import { expectClientParity, expectParity } from "./helpers/parity"

const vueItems = () => [
  h(VItem, { value: "vn" }, () => "Vietnam"),
  h(VGroup, { heading: "Europe" }, () => [h(VItem, { value: "de" }, () => "Germany"), h(VItem, { value: "fr", disabled: true }, () => "France")]),
]
const reactItems = [
  <RItem key="vn" value="vn">Vietnam</RItem>,
  <RGroup key="eu" heading="Europe">
    <RItem value="de">Germany</RItem>
    <RItem value="fr" disabled>France</RItem>
  </RGroup>,
]
const IGNORE = /^(?:dir|aria-controls|aria-activedescendant|data-state|style|data-side|data-align|data-dismissable-layer)$/

describe("Combobox", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`closed, ${size}, a picked value, a form name`, async () => {
      await expectParity(
        <RCombobox size={size} defaultValue="de" emptyText="No country" name="country" aria-label="Country">{reactItems}</RCombobox>,
        VCombobox,
        { size, defaultValue: "de", emptyText: "No country", name: "country", "aria-label": "Country" },
        { default: vueItems },
        { ignore: IGNORE },
      )
    })

  test("invalid and disabled", async () => {
    await expectParity(<RCombobox invalid disabled emptyText="None">{reactItems}</RCombobox>, VCombobox, { invalid: true, disabled: true, emptyText: "None" }, { default: vueItems }, { ignore: IGNORE })
  })

  test("open: groups, the check on the picked option", async () => {
    await expectClientParity(
      <RCombobox defaultOpen defaultValue="vn" emptyText="None">{reactItems}</RCombobox>,
      VCombobox,
      { defaultOpen: true, defaultValue: "vn", emptyText: "None" },
      { default: vueItems },
      { ignore: IGNORE },
    )
  })

  test("typing filters, arrows skip a disabled option, Enter picks", async () => {
    const wrapper = mount(VCombobox, { props: { emptyText: "None" }, slots: { default: vueItems }, attachTo: document.body })
    const input = wrapper.find('input[role="combobox"]')
    await input.setValue("an")
    const visible = () => [...document.querySelectorAll('[data-slot="combobox-item"]')].map((li) => li.textContent?.trim())
    expect(visible()).toEqual(["Germany", "France"])
    expect(document.querySelector('[data-highlighted]')?.textContent).toBe("Germany")
    await input.trigger("keydown", { key: "ArrowDown" })
    expect(document.querySelector('[data-highlighted]')?.textContent).toBe("Germany")
    await input.trigger("keydown", { key: "Enter" })
    expect(wrapper.emitted("update:value")).toEqual([["de"]])
    expect((input.element as HTMLInputElement).value).toBe("Germany")
    expect(input.attributes("aria-expanded")).toBe("false")
    await input.setValue("zz")
    expect(document.querySelector('[data-slot="combobox-empty"]')?.textContent).toBe("None")
    await input.trigger("keydown", { key: "Escape" })
    expect(input.attributes("aria-expanded")).toBe("false")
    expect((input.element as HTMLInputElement).value).toBe("Germany")
    wrapper.unmount()
  })

  test("the Enter that ends a composition after compositionend, as Safari sends it, picks nothing", async () => {
    const wrapper = mount(VCombobox, { props: { emptyText: "None" }, slots: { default: vueItems }, attachTo: document.body })
    const input = wrapper.find('input[role="combobox"]')
    await input.setValue("ger")
    await input.trigger("compositionend", { data: "ger" })
    await input.trigger("keydown", { key: "Enter", keyCode: 229 })
    expect(wrapper.emitted("update:value")).toBeUndefined()
    await input.trigger("keydown", { key: "Enter" })
    expect(wrapper.emitted("update:value")).toEqual([["de"]])
    wrapper.unmount()
  })
})
