// The searches of apps/docs/test/search-folding.json against the Angular adapters.
import { afterEach, describe, expect, test } from "vitest"

import { Command, CommandItem } from "@/registry/werewolf/angular/ui/command"
import { EmojiPicker } from "@/registry/werewolf/angular/ui/emoji-picker"
import { PhoneInput } from "@/registry/werewolf/angular/ui/phone-input"
import data from "../../../apps/docs/test/search-folding.json"
import { $, show, type, wait } from "./helpers/act"

Element.prototype.scrollIntoView ||= () => {}

let shown: ReturnType<typeof show>
afterEach(() => {
  shown.destroy()
  document.body.innerHTML = ""
})

async function draw(imports: readonly unknown[], template: string, fields: object = {}) {
  shown = show(imports, template, fields)
  document.body.append(shown.host)
  shown.draw()
  await wait(20)
}
async function search(selector: string, text: string) {
  type($<HTMLInputElement>(document, selector), text)
  shown.draw()
}
const all = (selector: string) => [...document.querySelectorAll(selector)]

describe("search ignores case and Latin accents", () => {
  test("Command", async () => {
    await draw(
      [Command, CommandItem],
      `<ww-command label="Places">@for (item of items; track item.value) {<ww-command-item [value]="item.value" [keywords]="item.keywords">{{ item.label }}</ww-command-item>}</ww-command>`,
      { items: data.command.items },
    )
    for (const [query, found] of data.command.cases as [string, string[]][]) {
      await search('[data-slot="command-input"]', query)
      expect(all('[role="option"]').map((option) => option.textContent?.trim()), query).toEqual(found)
    }
  })

  test("PhoneInput", async () => {
    await draw([PhoneInput], `<ww-phone-input />`)
    $(document, '[data-slot="phone-input-country"]').click()
    shown.draw()
    await wait(20)
    for (const [query, found] of data.phone.cases as [string, string[]][]) {
      await search('[data-slot="phone-input-search-input"]', query)
      expect(all('[data-slot="phone-input-option"] .truncate').map((name) => name.textContent?.trim()), query).toEqual(found)
    }
  })

  test("EmojiPicker", async () => {
    await draw([EmojiPicker], `<ww-emoji-picker [categories]="categories" />`, { categories: data.emoji.categories })
    for (const [query, found] of data.emoji.cases as [string, string[]][]) {
      await search('input[type="search"]', query)
      expect(all('[data-slot="emoji-picker-item"]').map((item) => item.getAttribute("aria-label")), query).toEqual(found)
    }
  })
})
