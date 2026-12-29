import { afterEach, describe, expect, test, vi } from "vitest"
import { defineComponent, h, nextTick, ref } from "vue"
import { mount, type VueWrapper } from "@vue/test-utils"

import { Tokenizer } from "@/registry/werewolf/vue/ui/tokenizer"

describe("Tokenizer interactions (Vue)", () => {
  let wrapper: VueWrapper | undefined

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    document.body.innerHTML = ""
  })

  const input = () => document.querySelector<HTMLInputElement>('[data-slot="tokenizer-input"]')!
  const tokenTexts = () =>
    [...document.querySelectorAll<HTMLElement>('[data-slot="token"]')].map((el) => el.textContent?.trim())
  const removeBtn = (val: string) => document.querySelector<HTMLButtonElement>(`[aria-label="Remove ${val}"]`)!
  const typeText = async (val: string) => {
    input().value = val
    input().dispatchEvent(new Event("input", { bubbles: true }))
    await nextTick()
  }
  const press = async (target: Element, key: string) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
    target.dispatchEvent(event)
    await nextTick()
    return event
  }

  test("[tags-input.add] typing and confirming with Enter or comma trims, adds once, empties draft, and keeps focus", async () => {
    wrapper = mount(Tokenizer, { attrs: { "aria-label": "Tags" }, attachTo: document.body })
    input().focus()
    await typeText("  design  ")
    await press(input(), "Enter")
    expect(tokenTexts()).toEqual(["design"])
    expect(input().value).toBe("")
    expect(document.activeElement).toBe(input())

    await typeText(" tokens ")
    await press(input(), ",")
    expect(tokenTexts()).toEqual(["design", "tokens"])
    expect(input().value).toBe("")
    expect(wrapper.emitted("update:value")).toEqual([[["design"]], [["design", "tokens"]]])

    await typeText("   ")
    await press(input(), "Enter")
    expect(tokenTexts()).toEqual(["design", "tokens"])
  })

  test("[tags-input.escape] Escape, blur, click editor, and Delete never remove a stale tag", async () => {
    const Host = defineComponent(() => () =>
      h("div", [
        h(Tokenizer, { "aria-label": "Tags", defaultValue: ["alpha", "beta"] }),
        h("button", { type: "button", id: "outside" }, "Outside"),
      ]),
    )
    wrapper = mount(Host, { attachTo: document.body })
    input().focus()
    await typeText("draft")
    const esc = await press(input(), "Escape")
    expect(esc.defaultPrevented).toBe(false)
    input().blur()
    input().focus()
    await press(input(), "Delete")
    expect(tokenTexts()).toEqual(["alpha", "beta"])

    removeBtn("beta").focus()
    await press(removeBtn("beta"), "Escape")
    await press(input(), "Delete")
    expect(tokenTexts()).toEqual(["alpha", "beta"])
  })

  test("[tags-input.leave] blur leaves uncommitted draft intact and remove button does not commit draft", async () => {
    const Host = defineComponent(() => () =>
      h("form", [
        h(Tokenizer, { "aria-label": "Tags", name: "tags", defaultValue: ["alpha", "beta"] }),
        h("button", { type: "button", id: "outside" }, "Outside"),
      ]),
    )
    wrapper = mount(Host, { attachTo: document.body })
    input().focus()
    await typeText("pending")
    document.querySelector<HTMLButtonElement>("#outside")!.focus()
    await nextTick()
    expect(tokenTexts()).toEqual(["alpha", "beta"])
    expect(input().value).toBe("pending")
    expect(new FormData(document.querySelector("form")!).getAll("tags")).toEqual(["alpha", "beta"])

    removeBtn("alpha").click()
    await nextTick()
    expect(tokenTexts()).toEqual(["beta"])
    expect(input().value).toBe("pending")
    expect(document.activeElement).toBe(input())
  })

  test("[tags-input.duplicates] rejects duplicate entries across Enter, comma, whitespace, and pasted text without duplicate key errors", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      wrapper = mount(Tokenizer, { props: { defaultValue: ["design"] }, attrs: { "aria-label": "Tags" }, attachTo: document.body })
      await typeText("design")
      await press(input(), "Enter")
      await typeText(" design ")
      await press(input(), ",")
      expect(tokenTexts()).toEqual(["design"])
      expect(wrapper.emitted("update:value")).toBeUndefined()
      expect(input().value).toBe(" design ")

      wrapper.unmount()
      wrapper = mount(Tokenizer, { props: { value: ["a", "a"], name: "tags" }, attrs: { "aria-label": "Tags" }, attachTo: document.body })
      expect(tokenTexts()).toEqual(["a", "a"])
      const keyWarnings = [...warnSpy.mock.calls, ...errSpy.mock.calls].filter((args) => String(args[0]).toLowerCase().includes("duplicate key"))
      expect(keyWarnings).toEqual([])
    } finally {
      warnSpy.mockRestore()
      errSpy.mockRestore()
    }
  })

  test("[tags-input.paste] pasting text inserts plain draft until Enter or comma commit", async () => {
    wrapper = mount(Tokenizer, { attrs: { "aria-label": "Tags" }, attachTo: document.body })
    input().focus()
    const paste = new Event("paste", { bubbles: true, cancelable: true })
    input().dispatchEvent(paste)
    await typeText("one, two")
    expect(paste.defaultPrevented).toBe(false)
    expect(tokenTexts()).toEqual([])
    await press(input(), "Enter")
    expect(tokenTexts()).toEqual(["one, two"])
  })

  test("[tags-input.submit] form submit tracks added, removed, cleared, and disabled tokens in order", async () => {
    const tags = ref(["one", "two"])
    const disabled = ref(false)
    const Host = defineComponent(() => () =>
      h("form", [
        h(Tokenizer, {
          "aria-label": "Tags",
          name: "tags",
          value: tags.value,
          disabled: disabled.value,
          "onUpdate:value": (next: string[] | undefined) => { tags.value = next ?? [] },
        }),
      ]),
    )
    wrapper = mount(Host, { attachTo: document.body })
    const form = () => document.querySelector("form")!

    await typeText("three")
    const draftEnter = await press(input(), "Enter")
    expect(draftEnter.defaultPrevented).toBe(true)
    expect(new FormData(form()).getAll("tags")).toEqual(["one", "two", "three"])

    await typeText("two")
    const dupEnter = await press(input(), "Enter")
    expect(dupEnter.defaultPrevented).toBe(true)
    await typeText("")

    const emptyEnter = await press(input(), "Enter")
    expect(emptyEnter.defaultPrevented).toBe(false)

    removeBtn("two").click()
    await nextTick()
    expect(new FormData(form()).getAll("tags")).toEqual(["one", "three"])

    disabled.value = true
    await nextTick()
    expect(new FormData(form()).getAll("tags")).toEqual([])

    disabled.value = false
    tags.value = []
    await nextTick()
    expect(new FormData(form()).getAll("tags")).toEqual([])
  })

  test("[tags-input.remove] [tags-input.flags] controlled hold keeps rejected tags out of view and focus-then-disable works", async () => {
    const val = ref(["a", "b"])
    const disabled = ref(false)
    const reject = ref(true)
    const calls: string[][] = []
    const Host = defineComponent(() => () =>
      h("div", [
        h(Tokenizer, {
          "aria-label": "Tags",
          value: val.value,
          disabled: disabled.value,
          "onUpdate:value": (next: string[] | undefined) => {
            if (!next) return
            calls.push(next)
            if (!reject.value) val.value = next
          },
        }),
      ]),
    )
    wrapper = mount(Host, { attachTo: document.body })
    await typeText("c")
    await press(input(), "Enter")
    expect(calls).toEqual([["a", "b", "c"]])
    expect(tokenTexts()).toEqual(["a", "b"])

    reject.value = false
    await typeText("")
    await press(input(), "Backspace")
    expect(tokenTexts()).toEqual(["a"])

    input().focus()
    disabled.value = true
    await nextTick()
    expect(input().disabled).toBe(true)
    expect(document.querySelectorAll('[data-slot="token-remove"]')).toHaveLength(0)
  })
})
