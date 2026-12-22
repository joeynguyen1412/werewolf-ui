import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { Tokenizer as ReactTokenizer } from "@/registry/werewolf/ui/tokenizer"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const tokenizer = sv(ui("tokenizer", "Tokenizer"), `<Tokenizer aria-label="Tags" {...p} />`, "let p = $props()")

function type(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event("input", { bubbles: true }))
  flushSync()
}

function press(input: HTMLInputElement, key: string) {
  input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }))
  flushSync()
}

describe("Tokenizer", () => {
  test.each([
    ["empty, with a placeholder", { placeholder: "Add a tag" }],
    ["values, size lg, a name", { defaultValue: ["design", "tokens"], size: "lg", name: "tags" }],
    ["disabled", { defaultValue: ["design"], disabled: true }],
    ["invalid, at its cap, own labels and a class", { defaultValue: ["a", "b"], max: 2, invalid: true, removeLabel: (v: string) => `Bỏ ${v}`, class: "max-w-sm" }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await expectParity(<ReactTokenizer aria-label="Tags" {...(rest as object)} className={className as string | undefined} />, tokenizer, { props })
  })

  test("Enter and a comma add, duplicates are skipped, Backspace and the remove button remove", async () => {
    const changes: string[][] = []
    const { host, destroy } = await mountSvelte(tokenizer, { defaultValue: ["a"], onValueChange: (v: string[]) => changes.push(v) })
    const input = host.querySelector<HTMLInputElement>('[data-slot="tokenizer-input"]')!
    expect(input.getAttribute("aria-label")).toBe("Tags")
    type(input, "b")
    press(input, "Enter")
    expect(changes.at(-1)).toEqual(["a", "b"])
    expect(input.value).toBe("")
    type(input, "a")
    press(input, ",")
    expect(changes.length).toBe(1)
    type(input, "")
    press(input, "Backspace")
    expect(changes.at(-1)).toEqual(["a"])
    host.querySelector<HTMLButtonElement>('[data-slot="token-remove"]')!.click()
    flushSync()
    expect(changes.at(-1)).toEqual([])
    expect(host.querySelectorAll('[data-slot="token"]').length).toBe(0)
    destroy()
  })

  test("bind:value starts from undefined and follows each change", async () => {
    const { host, destroy } = await mountSvelte(
      sv(ui("tokenizer", "Tokenizer"), `<Tokenizer bind:value aria-label="Tags" /><output>{JSON.stringify(value ?? null)}</output>`, "let value = $state<string[] | undefined>()"),
    )
    const input = host.querySelector<HTMLInputElement>("input")!
    type(input, "x")
    press(input, "Enter")
    expect(host.querySelector("output")!.textContent).toBe('["x"]')
    destroy()
  })
})
