import { mount } from "@vue/test-utils"
import { describe, expect, test } from "vitest"

import { Tokenizer as ReactTokenizer } from "@/registry/werewolf/ui/tokenizer"
import { Tokenizer } from "@/registry/werewolf/vue/ui/tokenizer"
import { expectParity } from "./helpers/parity"

describe("Tokenizer", () => {
  test.each([
    ["empty, with a placeholder", { placeholder: "Add a tag" }],
    ["values, size lg, a name", { defaultValue: ["design", "tokens"], size: "lg", name: "tags" }],
    ["disabled", { defaultValue: ["design"], disabled: true }],
    ["invalid, at its cap, own labels and a class", { defaultValue: ["a", "b"], max: 2, invalid: true, removeLabel: (v: string) => `Bỏ ${v}`, class: "max-w-sm" }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await expectParity(<ReactTokenizer aria-label="Tags" {...(rest as object)} className={className as string | undefined} />, Tokenizer, { "aria-label": "Tags", ...props })
  })

  test("Enter and a comma add, duplicates are skipped, Backspace and the remove button remove", async () => {
    const wrapper = mount(Tokenizer, { props: { defaultValue: ["a"] }, attrs: { "aria-label": "Tags" } })
    const input = wrapper.find("input")
    expect(input.attributes("aria-label")).toBe("Tags")
    await input.setValue("b")
    await input.trigger("keydown", { key: "Enter" })
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([["a", "b"]])
    expect((input.element as HTMLInputElement).value).toBe("")
    await input.setValue("a")
    await input.trigger("keydown", { key: "," })
    expect(wrapper.emitted("update:value")?.length).toBe(1)
    await input.setValue("")
    await input.trigger("keydown", { key: "Backspace" })
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([["a"]])
    await wrapper.find('[data-slot="token-remove"]').trigger("click")
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([[]])
  })
})
