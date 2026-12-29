import { afterEach, describe, expect, test } from "vitest"

import { Tokenizer } from "@/registry/werewolf/angular/ui/tokenizer"
import { change, key, show, type } from "./helpers/act"

describe("Tokenizer interactions (Angular)", () => {
  let unmount = () => {}

  afterEach(() => {
    unmount()
    document.body.innerHTML = ""
  })

  const input = () => document.querySelector<HTMLInputElement>('[data-slot="tokenizer-input"]')!
  const tokenTexts = () =>
    [...document.querySelectorAll<HTMLElement>('[data-slot="token"]')].map((el) => el.textContent?.trim())
  const removeBtn = (val: string) => document.querySelector<HTMLButtonElement>(`[aria-label="Remove ${val}"]`)!

  const open = (fields: Record<string, unknown> = {}, template = '<form><ww-tokenizer aria-label="Tags" [name]="name" [(value)]="value" [disabled]="disabled" [max]="max" (valueChange)="onValue($event)" /><button type="button" id="outside">Outside</button></form>') => {
    const changes: string[][] = []
    const shown = show(
      [Tokenizer],
      template,
      {
        name: "tags",
        value: [] as string[],
        disabled: false,
        max: undefined as number | undefined,
        onValue(v: string[]) { changes.push(v) },
        ...fields,
      },
    )
    unmount = shown.destroy
    return { ...shown, changes }
  }

  test("[tags-input.add] typing and confirming with Enter or comma trims, adds once, empties draft, and keeps focus", () => {
    const shown = open()
    input().focus()
    type(input(), "  design  ")
    key(input(), "Enter")
    shown.draw()
    expect(tokenTexts()).toEqual(["design"])
    expect(input().value).toBe("")
    expect(document.activeElement).toBe(input())

    type(input(), " tokens ")
    key(input(), ",")
    shown.draw()
    expect(tokenTexts()).toEqual(["design", "tokens"])
    expect(input().value).toBe("")
    expect(shown.changes).toEqual([["design"], ["design", "tokens"]])

    type(input(), "   ")
    key(input(), "Enter")
    shown.draw()
    expect(tokenTexts()).toEqual(["design", "tokens"])
  })

  test("[tags-input.escape] Escape, blur, click editor, and Delete never remove a stale tag", () => {
    const shown = open({ value: ["alpha", "beta"] })
    input().focus()
    type(input(), "draft")
    const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
    input().dispatchEvent(esc)
    expect(esc.defaultPrevented).toBe(false)
    input().blur()
    input().focus()
    key(input(), "Delete")
    shown.draw()
    expect(tokenTexts()).toEqual(["alpha", "beta"])

    removeBtn("beta").focus()
    removeBtn("beta").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
    key(input(), "Delete")
    shown.draw()
    expect(tokenTexts()).toEqual(["alpha", "beta"])
  })

  test("[tags-input.leave] blur leaves uncommitted draft intact and remove button does not commit draft", () => {
    const shown = open({ value: ["alpha", "beta"] })
    input().focus()
    type(input(), "pending")
    document.querySelector<HTMLButtonElement>("#outside")!.focus()
    shown.draw()
    expect(tokenTexts()).toEqual(["alpha", "beta"])
    expect(input().value).toBe("pending")
    expect(new FormData(document.querySelector("form")!).getAll("tags")).toEqual(["alpha", "beta"])

    removeBtn("alpha").click()
    shown.draw()
    expect(tokenTexts()).toEqual(["beta"])
    expect(input().value).toBe("pending")
    expect(document.activeElement).toBe(input())
  })

  test("[tags-input.duplicates] rejects duplicate entries across Enter, comma, whitespace, and pasted text", () => {
    const shown = open({ value: ["design"] })
    type(input(), "design")
    key(input(), "Enter")
    shown.draw()
    type(input(), " design ")
    key(input(), ",")
    shown.draw()
    expect(tokenTexts()).toEqual(["design"])
    expect(shown.changes).toEqual([])
    expect(input().value).toBe(" design ")

    change(shown.fixture, { value: ["a", "a"] })
    expect(tokenTexts()).toEqual(["a", "a"])
  })

  test("[tags-input.paste] pasting text inserts plain draft until Enter or comma commit", () => {
    const shown = open()
    input().focus()
    const paste = new Event("paste", { bubbles: true, cancelable: true })
    input().dispatchEvent(paste)
    type(input(), "one, two")
    shown.draw()
    expect(paste.defaultPrevented).toBe(false)
    expect(tokenTexts()).toEqual([])
    key(input(), "Enter")
    shown.draw()
    expect(tokenTexts()).toEqual(["one, two"])
  })

  test("[tags-input.submit] form submit tracks added, removed, cleared, and disabled tokens in order", () => {
    const shown = open({ value: ["one", "two"] })
    const form = () => document.querySelector("form")!

    type(input(), "three")
    const draftEnter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })
    input().dispatchEvent(draftEnter)
    shown.draw()
    expect(draftEnter.defaultPrevented).toBe(true)
    expect(new FormData(form()).getAll("tags")).toEqual(["one", "two", "three"])

    type(input(), "two")
    const dupEnter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })
    input().dispatchEvent(dupEnter)
    shown.draw()
    expect(dupEnter.defaultPrevented).toBe(true)
    type(input(), "")

    const emptyEnter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })
    input().dispatchEvent(emptyEnter)
    expect(emptyEnter.defaultPrevented).toBe(false)

    removeBtn("two").click()
    shown.draw()
    expect(new FormData(form()).getAll("tags")).toEqual(["one", "three"])

    change(shown.fixture, { disabled: true })
    expect(new FormData(form()).getAll("tags")).toEqual([])

    change(shown.fixture, { disabled: false, value: [] })
    expect(new FormData(form()).getAll("tags")).toEqual([])
  })

  test("[tags-input.remove] [tags-input.flags] Backspace, focus-then-disable, and controlled clear", () => {
    const shown = open({ value: ["a", "b"] })
    input().focus()
    type(input(), "draft")
    key(input(), "Backspace")
    shown.draw()
    expect(tokenTexts()).toEqual(["a", "b"])

    type(input(), "")
    key(input(), "Backspace")
    shown.draw()
    expect(tokenTexts()).toEqual(["a"])

    change(shown.fixture, { value: [] })
    expect(tokenTexts()).toEqual([])

    input().focus()
    change(shown.fixture, { disabled: true })
    expect(input().disabled).toBe(true)
    expect(document.querySelectorAll('[data-slot="token-remove"]')).toHaveLength(0)
  })
})
