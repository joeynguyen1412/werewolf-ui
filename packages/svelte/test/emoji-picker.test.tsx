import { describe, expect, test } from "vitest"
import { flushSync, tick } from "svelte"

import { EmojiPicker as REmojiPicker } from "@/registry/werewolf/ui/emoji-picker"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const categories = [
  { id: "smileys", label: "Smileys", emojis: [{ emoji: "😀", name: "grinning face", keywords: ["happy"] }, { emoji: "😂", name: "tears of joy" }, { emoji: "🙂", name: "slight smile" }] },
  { id: "custom", label: "Mine", emojis: [{ emoji: "🐺", name: "wolf" }] },
]
const picker = sv(ui("emoji-picker", "EmojiPicker"), "<EmojiPicker {...p} />", "let p = $props()")

describe("EmojiPicker", () => {
  test("default set with frequent emoji", async () => {
    await expectParity(<REmojiPicker frequent={["👍", "🐺", "x"]} />, picker, { props: { frequent: ["👍", "🐺", "x"] }, ignore: /^aria-labelledby$/ })
  })

  test("own categories, columns, labels, no preview", async () => {
    const props = { categories, columns: 2, showPreview: false, labels: { search: "Tìm" } }
    await expectParity(<REmojiPicker {...props} />, picker, { props, ignore: /^aria-labelledby$/ })
  })

  test("search, keys and selection", async () => {
    const picked: string[] = []
    const { host, destroy } = await mountSvelte(picker, { categories, columns: 2, onEmojiSelect: (e: string) => picked.push(e) }, document.body.appendChild(document.createElement("div")))
    const input = host.querySelector<HTMLInputElement>('input[type="search"]')!
    const type = (value: string) => {
      input.value = value
      input.dispatchEvent(new Event("input", { bubbles: true }))
      flushSync()
    }
    const key = (el: Element, name: string) => {
      el.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }))
      flushSync()
    }
    type("hap")
    expect([...host.querySelectorAll('[data-slot="emoji-picker-item"]')].map((b) => b.textContent!.trim())).toEqual(["😀"])
    expect(host.querySelector('[data-slot="emoji-picker-nav"]')).toBeNull()
    input.focus()
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true }))
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }))
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", isComposing: true, bubbles: true, cancelable: true }))
    flushSync()
    expect(picked).toEqual([])
    expect(document.activeElement).toBe(input)
    key(input, "Enter")
    expect(picked).toEqual(["😀"])
    type("zzz")
    expect(host.querySelector('[data-slot="emoji-picker-empty"]')!.textContent).toBe("No emoji found")
    type("")
    key(input, "ArrowDown")
    await tick()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(document.activeElement?.textContent?.trim()).toBe("😀")
    key(host.querySelector('[data-index="0"]')!, "ArrowDown")
    await tick()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(document.activeElement?.getAttribute("data-index")).toBe("2")
    key(host.querySelector('[data-index="2"]')!, "ArrowDown")
    await tick()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(document.activeElement?.textContent?.trim()).toBe("🐺")
    key(host.querySelector('[data-index="3"]')!, "ArrowUp")
    await tick()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(document.activeElement?.getAttribute("data-index")).toBe("2")
    host.querySelector('[data-index="2"]')!.dispatchEvent(new FocusEvent("focus"))
    flushSync()
    expect(host.querySelector('[data-slot="emoji-picker-preview"]')!.textContent).toContain("slight smile")
    host.querySelector<HTMLButtonElement>('[data-index="1"]')!.click()
    expect(picked.at(-1)).toBe("😂")
    destroy()
  })
})
