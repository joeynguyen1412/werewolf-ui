// The searches of apps/docs/test/search-folding.json against the Vue adapters.
import { afterEach, describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils"

import { Command, CommandItem } from "@/registry/werewolf/vue/ui/command"
import { EmojiPicker } from "@/registry/werewolf/vue/ui/emoji-picker"
import { PhoneInput } from "@/registry/werewolf/vue/ui/phone-input"
import data from "../../../apps/docs/test/search-folding.json"

Element.prototype.scrollIntoView ||= () => {}

let wrapper: VueWrapper<any>
afterEach(() => {
  wrapper.unmount()
  document.body.innerHTML = ""
})

async function search(selector: string, text: string) {
  const field = document.querySelector<HTMLInputElement>(selector)!
  field.value = text
  field.dispatchEvent(new Event("input", { bubbles: true }))
  await nextTick()
}
const all = (selector: string) => [...document.querySelectorAll(selector)]
async function draw(component: any, props: Record<string, unknown>, slots?: Record<string, () => unknown>) {
  wrapper = mount(component, { props, slots, attachTo: document.body }) as VueWrapper<any>
  await flushPromises()
}

describe("search ignores case and Latin accents", () => {
  test("Command", async () => {
    await draw(Command, { label: "Places" }, { default: () => data.command.items.map(({ value, label, keywords }) => h(CommandItem, { key: value, value, keywords }, () => label)) })
    for (const [query, found] of data.command.cases as [string, string[]][]) {
      await search('[data-slot="command-input"]', query)
      expect(all('[role="option"]').map((option) => option.textContent?.trim()), query).toEqual(found)
    }
  })

  test("PhoneInput", async () => {
    await draw(PhoneInput, {})
    document.querySelector<HTMLElement>('[data-slot="phone-input-country"]')!.click()
    await flushPromises()
    for (const [query, found] of data.phone.cases as [string, string[]][]) {
      await search('[data-slot="phone-input-search-input"]', query)
      expect(all('[data-slot="phone-input-option"] .truncate').map((name) => name.textContent?.trim()), query).toEqual(found)
    }
  })

  test("EmojiPicker", async () => {
    await draw(EmojiPicker, { categories: data.emoji.categories })
    for (const [query, found] of data.emoji.cases as [string, string[]][]) {
      await search('input[type="search"]', query)
      expect(all('[data-slot="emoji-picker-item"]').map((item) => item.getAttribute("aria-label")), query).toEqual(found)
    }
  })
})
