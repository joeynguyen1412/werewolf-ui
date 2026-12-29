// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import { expectRovingFocus } from "./helpers/keyboard"
import spec from "../../../components/emoji-picker.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { EMOJI_CATEGORIES } from "@/registry/werewolf/lib/emoji-data"
import { EmojiPicker, emojiPickerEmptyClassName } from "@/registry/werewolf/ui/emoji-picker"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const pickerSpec = spec as ComponentSpec
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const slot = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)
const setValue = (input: HTMLInputElement, value: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value)
  input.dispatchEvent(new Event("input", { bubbles: true }))
}
const press = (element: Element, key: string) => element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }))

describe("emoji data", () => {
  test("536 emoji in eight categories, each named, none twice", () => {
    expect(EMOJI_CATEGORIES.map((c) => c.id)).toEqual(["smileys", "people", "animals", "food", "activities", "travel", "objects", "symbols"])
    const all = EMOJI_CATEGORIES.flatMap((c) => c.emojis)
    expect(all).toHaveLength(536)
    expect(new Set(all.map((e) => e.emoji)).size).toBe(all.length)
    for (const emoji of all) expect(emoji.name.trim().length, emoji.emoji).toBeGreaterThan(0)
  })
})

describe("EmojiPicker", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  test("is a named group with a search field, category buttons and named emoji buttons in sections", () => {
    const out = dom(<EmojiPicker />)
    const group = slot(out, "emoji-picker")!
    expect(group.getAttribute("role")).toBe("group")
    expect(group.getAttribute("aria-label")).toBe("Emoji")
    expect(out.querySelector('input[type="search"]')?.getAttribute("aria-label")).toBe("Search emoji")
    expect(out.querySelectorAll('[data-slot="emoji-picker-category"]')).toHaveLength(8)
    expect(slot(out, "emoji-picker-category")?.getAttribute("aria-current")).toBe("true")
    const sections = [...out.querySelectorAll("section")]
    expect(sections).toHaveLength(8)
    expect(document.body.contains(sections[0])).toBe(false)
    expect(out.querySelector(`#${sections[0].getAttribute("aria-labelledby")}`)?.textContent).toBe("Smileys")
    const thumbs = out.querySelector('[aria-label="thumbs up"]')!
    expect(thumbs.textContent).toBe("👍")
    expect(slot(out, "emoji-picker-preview")?.getAttribute("aria-hidden")).toBe("true")
  })

  test("frequent emoji come first in their own section", () => {
    const out = dom(<EmojiPicker frequent={["🎉", "👍"]} />)
    const first = out.querySelector("section")!
    expect(first.getAttribute("data-section")).toBe("frequent")
    expect([...first.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"))).toEqual(["party popper", "thumbs up"])
    expect(out.querySelectorAll('[data-slot="emoji-picker-category"]')).toHaveLength(9)
  })

  test("only one emoji is in the tab order", () => {
    const out = dom(<EmojiPicker />)
    const items = [...out.querySelectorAll('[data-slot="emoji-picker-item"]')]
    expect(items.filter((item) => item.getAttribute("tabindex") === "0")).toHaveLength(1)
    expect(items[0].getAttribute("tabindex")).toBe("0")
  })

  test("search filters by name and words, hides the categories, and says when nothing matches", async () => {
    const picked: string[] = []
    await act(async () => root.render(<EmojiPicker onEmojiSelect={(e) => picked.push(e)} />))
    const search = container.querySelector<HTMLInputElement>('input[type="search"]')!
    await act(async () => setValue(search, "party"))
    expect(slot(container, "emoji-picker-nav")).toBeNull()
    const results = [...container.querySelectorAll('[data-slot="emoji-picker-item"]')].map((b) => b.textContent)
    expect(results).toContain("🥳")
    expect(results).toContain("🎉")
    expect(slot(container, "emoji-picker-heading")?.textContent).toBe("Results")
    await act(async () => press(search, "Enter"))
    expect(picked).toEqual([results[0]])
    await act(async () => setValue(search, "zzzqqq"))
    const empty = slot(container, "emoji-picker-empty")!
    expect(empty.getAttribute("role")).toBe("status")
    expect(empty.textContent).toBe("No emoji found")
  })

  test("search ignores Enter and ArrowDown during IME composition (text-input.enter)", async () => {
    const picked: string[] = []
    await act(async () => root.render(<EmojiPicker onEmojiSelect={(e) => picked.push(e)} />))
    const search = container.querySelector<HTMLInputElement>('input[type="search"]')!
    search.focus()
    await act(async () => setValue(search, "party"))
    await act(async () => {
      search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true }))
      search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }))
      search.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", isComposing: true, bubbles: true, cancelable: true }))
    })
    expect(picked).toEqual([])
    expect(document.activeElement).toBe(search)
  })

  test("search ignores case and Vietnamese-style accents on the query", async () => {
    await act(async () => root.render(<EmojiPicker />))
    const search = container.querySelector<HTMLInputElement>('input[type="search"]')!
    await act(async () => setValue(search, "THÚMBS"))
    expect(container.querySelector('[aria-label="thumbs up"]')).not.toBeNull()
  })

  test("shared keyboard behaviors: Left, Right, Home and End move through the grid without wrapping", async () => {
    await act(async () => root.render(<EmojiPicker columns={8} />))
    const items = [...container.querySelectorAll<HTMLButtonElement>('[data-slot="emoji-picker-item"]')]
    await expectRovingFocus(items, { loop: false })
  })

  test("the arrow keys move through the grid, Up from the first row returns to search", async () => {
    await act(async () => root.render(<EmojiPicker columns={8} />))
    const search = container.querySelector<HTMLInputElement>('input[type="search"]')!
    const items = () => [...container.querySelectorAll<HTMLButtonElement>('[data-slot="emoji-picker-item"]')]
    search.focus()
    await act(async () => press(search, "ArrowDown"))
    expect(document.activeElement).toBe(items()[0])
    await act(async () => press(items()[0], "ArrowRight"))
    expect(document.activeElement).toBe(items()[1])
    await act(async () => press(items()[1], "ArrowDown"))
    expect(document.activeElement).toBe(items()[9])
    expect(items()[9].getAttribute("tabindex")).toBe("0")
    expect(items()[0].getAttribute("tabindex")).toBe("-1")
    await act(async () => press(items()[9], "ArrowUp"))
    expect(document.activeElement).toBe(items()[1])
    await act(async () => press(items()[1], "ArrowUp"))
    expect(document.activeElement).toBe(search)
    await act(async () => press(search, "ArrowDown"))
    await act(async () => press(document.activeElement!, "End"))
    expect(document.activeElement).toBe(items().at(-1))
    await act(async () => press(document.activeElement!, "Home"))
    expect(document.activeElement).toBe(items()[0])
  })

  test("Down from the last row of a section keeps the column in the next section", async () => {
    const categories = [
      { id: "a", label: "A", emojis: ["😀", "😃", "😄"].map((emoji) => ({ emoji, name: emoji })) },
      { id: "b", label: "B", emojis: ["🐶", "🐱", "🐭"].map((emoji) => ({ emoji, name: emoji })) },
    ]
    await act(async () => root.render(<EmojiPicker categories={categories} columns={2} />))
    const items = () => [...container.querySelectorAll<HTMLButtonElement>('[data-slot="emoji-picker-item"]')]
    items()[1].focus()
    await act(async () => press(items()[1], "ArrowDown"))
    expect(document.activeElement?.textContent).toBe("😄")
    await act(async () => press(items()[2], "ArrowDown"))
    expect(document.activeElement?.textContent).toBe("🐶")
    await act(async () => press(items()[3], "ArrowUp"))
    expect(document.activeElement?.textContent).toBe("😄")
  })

  test("a click picks the emoji, and focus or the pointer shows it in the preview", async () => {
    const picked: string[] = []
    await act(async () => root.render(<EmojiPicker onEmojiSelect={(e) => picked.push(e)} />))
    const thumbs = container.querySelector<HTMLButtonElement>('[aria-label="thumbs up"]')!
    await act(async () => thumbs.focus())
    expect(slot(container, "emoji-picker-preview")?.textContent).toBe("👍thumbs up")
    await act(async () => thumbs.click())
    expect(picked).toEqual(["👍"])
  })

  test("labels and categories translate the picker", () => {
    const out = dom(
      <EmojiPicker
        labels={{ picker: "Biểu tượng cảm xúc", search: "Tìm biểu tượng cảm xúc", searchPlaceholder: "Tìm kiếm" }}
        categories={[{ id: "smileys", label: "Mặt cười", emojis: [{ emoji: "😀", name: "mặt cười" }] }]}
      />
    )
    expect(slot(out, "emoji-picker")?.getAttribute("aria-label")).toBe("Biểu tượng cảm xúc")
    expect(out.querySelector("input")?.getAttribute("placeholder")).toBe("Tìm kiếm")
    expect(slot(out, "emoji-picker-category")?.getAttribute("aria-label")).toBe("Mặt cười")
    expect(slot(out, "emoji-picker-heading")?.textContent).toBe("Mặt cười")
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const out = dom(<EmojiPicker />)
    const slots: Record<string, string> = {
      root: "emoji-picker",
      nav: "emoji-picker-nav",
      category: "emoji-picker-category",
      viewport: "emoji-picker-viewport",
      section: "emoji-picker-section",
      heading: "emoji-picker-heading",
      item: "emoji-picker-item",
      preview: "emoji-picker-preview",
    }
    for (const binding of bindingsFor(pickerSpec, {})) {
      if (binding.part === "empty") {
        expect(emojiPickerEmptyClassName.split(" "), binding.className).toContain(binding.className)
        continue
      }
      const element = slot(out, slots[binding.part])
      expect(element?.classList.contains(binding.className), `${binding.scope} ${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).not.toContain("undefined")
      if (!example.code.startsWith("<Popover")) expect(out).toContain('data-slot="emoji-picker"')
    })
  }

  test("the Vietnamese preview translates the categories and declares them", () => {
    const defaults = defaultValues(controlsFor(pickerSpec))
    const vi = previewCode(previewTree(pickerSpec, defaults, "vi"), "vi")
    expect(vi).toContain('import { EMOJI_CATEGORIES } from "@/lib/emoji-data"')
    expect(vi).toContain("categories={emojiCategoriesVi}")
    expect(vi).toContain('"smileys":"Mặt cười"')
  })
})
