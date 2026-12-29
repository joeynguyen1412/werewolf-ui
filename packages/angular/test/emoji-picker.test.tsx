import { describe, expect, test } from "vitest"

import { EmojiPicker as AEmojiPicker } from "@/registry/werewolf/angular/ui/emoji-picker"
import { EmojiPicker as REmojiPicker } from "@/registry/werewolf/ui/emoji-picker"
import { show, type } from "./helpers/act"
import { sameAsReact } from "./helpers/from-react"

const categories = [
  { id: "smileys", label: "Smileys", emojis: [{ emoji: "😀", name: "grinning face", keywords: ["happy"] }, { emoji: "😂", name: "tears of joy" }, { emoji: "🙂", name: "slight smile" }] },
  { id: "custom", label: "Mine", emojis: [{ emoji: "🐺", name: "wolf" }] },
]

describe("EmojiPicker", () => {
  test("default set with frequent emoji", async () => {
    await sameAsReact(<REmojiPicker frequent={["👍", "🐺", "x"]} />, { ignore: /^aria-labelledby$/ })
  })

  test("own categories, columns, labels, no preview", async () => {
    const props = { categories, columns: 2, showPreview: false, labels: { search: "Tìm" } }
    await sameAsReact(<REmojiPicker {...props} />, { ignore: /^aria-labelledby$/ })
  })

  test("search ignores Enter and ArrowDown during IME composition (text-input.enter)", () => {
    const { host, state, draw } = show([AEmojiPicker], '<ww-emoji-picker [categories]="categories" (emojiSelect)="picked.push($event)" />', { categories, picked: [] as string[] })
    const input = host.querySelector<HTMLInputElement>('input[type="search"]')!
    input.focus()
    type(input, "hap")
    draw()
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true }))
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }))
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", isComposing: true, bubbles: true, cancelable: true }))
    draw()
    expect(state.picked).toEqual([])
    expect(document.activeElement).toBe(input)
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    draw()
    expect(state.picked).toEqual(["😀"])
  })
})
