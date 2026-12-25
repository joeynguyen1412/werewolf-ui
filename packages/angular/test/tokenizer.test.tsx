import { describe, test } from "vitest"

import { Tokenizer as ReactTokenizer } from "@/registry/werewolf/ui/tokenizer"
import { sameAsReact } from "./helpers/from-react"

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
    await sameAsReact(<ReactTokenizer aria-label="Tags" {...(rest as object)} className={className as string | undefined} />)
  })
})
