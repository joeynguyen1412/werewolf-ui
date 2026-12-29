import { afterEach, describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { mountSvelte, sv, ui } from "./helpers/parity"

const tokenizer = sv(ui("tokenizer", "Tokenizer"), `<Tokenizer {...p} />`, "let p = $props()")

describe("Tokenizer interactions (Svelte)", () => {
  let destroy: (() => void) | undefined

  afterEach(() => {
    destroy?.()
    destroy = undefined
    document.body.innerHTML = ""
  })

  const input = () => document.querySelector<HTMLInputElement>('[data-slot="tokenizer-input"]')!
  const tokenTexts = () =>
    [...document.querySelectorAll<HTMLElement>('[data-slot="token"]')].map((el) => el.textContent?.trim())
  const removeBtn = (val: string) => document.querySelector<HTMLButtonElement>(`[aria-label="Remove ${val}"]`)!
  const typeText = (val: string) => {
    input().value = val
    input().dispatchEvent(new Event("input", { bubbles: true }))
    flushSync()
  }
  const press = (target: Element, key: string) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
    target.dispatchEvent(event)
    flushSync()
    return event
  }

  test("[tags-input.add] typing and confirming with Enter or comma trims, adds once, empties draft, and keeps focus", async () => {
    const changes: string[][] = []
    const mounted = await mountSvelte(tokenizer, { "aria-label": "Tags", onValueChange: (v: string[]) => changes.push(v) })
    destroy = mounted.destroy
    input().focus()
    typeText("  design  ")
    press(input(), "Enter")
    expect(tokenTexts()).toEqual(["design"])
    expect(input().value).toBe("")
    expect(document.activeElement).toBe(input())

    typeText(" tokens ")
    press(input(), ",")
    expect(tokenTexts()).toEqual(["design", "tokens"])
    expect(input().value).toBe("")
    expect(changes).toEqual([["design"], ["design", "tokens"]])

    typeText("   ")
    press(input(), "Enter")
    expect(tokenTexts()).toEqual(["design", "tokens"])
  })

  test("[tags-input.escape] Escape, blur, click editor, and Delete never remove a stale tag", async () => {
    const source = sv(
      ui("tokenizer", "Tokenizer"),
      `<Tokenizer aria-label="Tags" defaultValue={["alpha", "beta"]} /><button type="button" id="outside">Outside</button>`,
    )
    const mounted = await mountSvelte(source, {})
    destroy = mounted.destroy
    input().focus()
    typeText("draft")
    const esc = press(input(), "Escape")
    expect(esc.defaultPrevented).toBe(false)
    input().blur()
    input().focus()
    press(input(), "Delete")
    expect(tokenTexts()).toEqual(["alpha", "beta"])

    removeBtn("beta").focus()
    press(removeBtn("beta"), "Escape")
    press(input(), "Delete")
    expect(tokenTexts()).toEqual(["alpha", "beta"])
  })

  test("[tags-input.leave] blur leaves uncommitted draft intact and remove button does not commit draft", async () => {
    const source = sv(
      ui("tokenizer", "Tokenizer"),
      `<form><Tokenizer aria-label="Tags" name="tags" defaultValue={["alpha", "beta"]} /><button type="button" id="outside">Outside</button></form>`,
    )
    const mounted = await mountSvelte(source, {})
    destroy = mounted.destroy
    input().focus()
    typeText("pending")
    document.querySelector<HTMLButtonElement>("#outside")!.focus()
    flushSync()
    expect(tokenTexts()).toEqual(["alpha", "beta"])
    expect(input().value).toBe("pending")
    expect(new FormData(document.querySelector("form")!).getAll("tags")).toEqual(["alpha", "beta"])

    removeBtn("alpha").click()
    flushSync()
    expect(tokenTexts()).toEqual(["beta"])
    expect(input().value).toBe("pending")
    expect(document.activeElement).toBe(input())
  })

  test("[tags-input.duplicates] rejects duplicate entries across Enter, comma, whitespace, and pasted text", async () => {
    const changes: string[][] = []
    let mounted = await mountSvelte(tokenizer, { "aria-label": "Tags", defaultValue: ["design"], onValueChange: (v: string[]) => changes.push(v) })
    destroy = mounted.destroy
    typeText("design")
    press(input(), "Enter")
    typeText(" design ")
    press(input(), ",")
    expect(tokenTexts()).toEqual(["design"])
    expect(changes).toEqual([])
    expect(input().value).toBe(" design ")

    destroy()
    mounted = await mountSvelte(tokenizer, { "aria-label": "Tags", value: ["a", "a"], name: "tags" })
    destroy = mounted.destroy
    expect(tokenTexts()).toEqual(["a", "a"])
  })

  test("[tags-input.paste] pasting text inserts plain draft until Enter or comma commit", async () => {
    const mounted = await mountSvelte(tokenizer, { "aria-label": "Tags" })
    destroy = mounted.destroy
    input().focus()
    const paste = new Event("paste", { bubbles: true, cancelable: true })
    input().dispatchEvent(paste)
    typeText("one, two")
    expect(paste.defaultPrevented).toBe(false)
    expect(tokenTexts()).toEqual([])
    press(input(), "Enter")
    expect(tokenTexts()).toEqual(["one, two"])
  })

  test("[tags-input.submit] form submit tracks added, removed, cleared, and disabled tokens in order", async () => {
    const source = sv(
      ui("tokenizer", "Tokenizer"),
      `<form><Tokenizer aria-label="Tags" name="tags" bind:value {disabled} /><button type="button" id="disable" onclick={() => (disabled = true)}>D</button><button type="button" id="enable" onclick={() => { disabled = false; value = [] }}>E</button></form>`,
      `let value = $state(["one", "two"])\nlet disabled = $state(false)`,
    )
    const mounted = await mountSvelte(source, {})
    destroy = mounted.destroy
    const form = () => document.querySelector("form")!

    typeText("three")
    const draftEnter = press(input(), "Enter")
    expect(draftEnter.defaultPrevented).toBe(true)
    expect(new FormData(form()).getAll("tags")).toEqual(["one", "two", "three"])

    typeText("two")
    const dupEnter = press(input(), "Enter")
    expect(dupEnter.defaultPrevented).toBe(true)
    typeText("")

    const emptyEnter = press(input(), "Enter")
    expect(emptyEnter.defaultPrevented).toBe(false)

    removeBtn("two").click()
    flushSync()
    expect(new FormData(form()).getAll("tags")).toEqual(["one", "three"])

    document.querySelector<HTMLButtonElement>("#disable")!.click()
    flushSync()
    expect(new FormData(form()).getAll("tags")).toEqual([])

    document.querySelector<HTMLButtonElement>("#enable")!.click()
    flushSync()
    expect(new FormData(form()).getAll("tags")).toEqual([])
  })

  test("[tags-input.remove] [tags-input.flags] controlled hold, Backspace, and focus-then-disable", async () => {
    const calls: string[][] = []
    const source = sv(
      ui("tokenizer", "Tokenizer"),
      `<Tokenizer aria-label="Tags" bind:value={() => held, () => {}} onValueChange={(next) => { calls.push(next); if (!reject) held = next }} {disabled} /><button type="button" id="accept" onclick={() => (reject = false)}>A</button><button type="button" id="disable" onclick={() => (disabled = true)}>D</button>`,
      `let { calls } = $props()\nlet held = $state(["a", "b"])\nlet reject = $state(true)\nlet disabled = $state(false)`,
    )
    const mounted = await mountSvelte(source, { calls })
    destroy = mounted.destroy

    typeText("c")
    press(input(), "Enter")
    expect(calls).toEqual([["a", "b", "c"]])
    expect(tokenTexts()).toEqual(["a", "b"])

    document.querySelector<HTMLButtonElement>("#accept")!.click()
    flushSync()
    typeText("")
    press(input(), "Backspace")
    expect(tokenTexts()).toEqual(["a"])

    input().focus()
    document.querySelector<HTMLButtonElement>("#disable")!.click()
    flushSync()
    expect(input().disabled).toBe(true)
    expect(document.querySelectorAll('[data-slot="token-remove"]')).toHaveLength(0)
  })
})
