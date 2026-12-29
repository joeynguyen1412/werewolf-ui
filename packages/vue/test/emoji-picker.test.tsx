import { describe, expect, test } from "vitest"
import { nextTick } from "vue"
import { mount } from "@vue/test-utils"

import { EmojiPicker as REmojiPicker } from "@/registry/werewolf/ui/emoji-picker"
import { EmojiPicker as VEmojiPicker } from "@/registry/werewolf/vue/ui/emoji-picker"
import { expectParity } from "./helpers/parity"

const categories = [
  { id: "smileys", label: "Smileys", emojis: [{ emoji: "😀", name: "grinning face", keywords: ["happy"] }, { emoji: "😂", name: "tears of joy" }, { emoji: "🙂", name: "slight smile" }] },
  { id: "custom", label: "Mine", emojis: [{ emoji: "🐺", name: "wolf" }] },
]

describe("EmojiPicker", () => {
  test("default set with frequent emoji", async () => {
    await expectParity(<REmojiPicker frequent={["👍", "🐺", "x"]} />, VEmojiPicker, { frequent: ["👍", "🐺", "x"] }, {}, { ignore: /^aria-labelledby$/ })
  })

  test("own categories, columns, labels, no preview", async () => {
    await expectParity(
      <REmojiPicker categories={categories} columns={2} showPreview={false} labels={{ search: "Tìm" }} />,
      VEmojiPicker,
      { categories, columns: 2, showPreview: false, labels: { search: "Tìm" } },
      {},
      { ignore: /^aria-labelledby$/ },
    )
  })

  test("search, keys and selection", async () => {
    const wrapper = mount(VEmojiPicker, { props: { categories, columns: 2 }, attachTo: document.body })
    const input = wrapper.find('input[type="search"]')
    await input.setValue("hap")
    expect(wrapper.findAll('[data-slot="emoji-picker-item"]').map((b) => b.text())).toEqual(["😀"])
    expect(wrapper.find('[data-slot="emoji-picker-nav"]').exists()).toBe(false)
    ;(input.element as HTMLInputElement).focus()
    input.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true }))
    input.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }))
    input.element.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", isComposing: true, bubbles: true, cancelable: true }))
    await nextTick()
    expect(wrapper.emitted("emojiSelect")).toBeUndefined()
    expect(document.activeElement).toBe(input.element)
    await input.trigger("keydown", { key: "Enter" })
    expect(wrapper.emitted("emojiSelect")).toEqual([["😀"]])
    await input.setValue("zzz")
    expect(wrapper.find('[data-slot="emoji-picker-empty"]').text()).toBe("No emoji found")
    await input.setValue("")
    await input.trigger("keydown", { key: "ArrowDown" })
    await nextTick()
    expect(document.activeElement?.textContent?.trim()).toBe("😀")
    await wrapper.find('[data-index="0"]').trigger("keydown", { key: "ArrowDown" })
    await nextTick()
    expect(document.activeElement?.getAttribute("data-index")).toBe("2")
    await wrapper.find('[data-index="2"]').trigger("keydown", { key: "ArrowDown" })
    await nextTick()
    expect(document.activeElement?.textContent?.trim()).toBe("🐺")
    await wrapper.find('[data-index="3"]').trigger("keydown", { key: "ArrowUp" })
    await nextTick()
    expect(document.activeElement?.getAttribute("data-index")).toBe("2")
    await wrapper.find('[data-index="2"]').trigger("focus")
    expect(wrapper.find('[data-slot="emoji-picker-preview"]').text()).toContain("slight smile")
    await wrapper.find('[data-index="1"]').trigger("click")
    expect(wrapper.emitted("emojiSelect")?.at(-1)).toEqual(["😂"])
    wrapper.unmount()
  })
})
