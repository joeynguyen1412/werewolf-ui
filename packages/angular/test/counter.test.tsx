import { describe, test } from "vitest"

import { Counter as ReactCounter } from "@/registry/werewolf/ui/counter"
import { sameAsReact } from "./helpers/from-react"

function key(input: HTMLInputElement, name: string) {
  input.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }))
  flushSync()
}

describe("Counter", () => {
  test.each(["sm", "md", "lg", "xl"] as const)("size %s matches React", async (size) => {
    await sameAsReact(<ReactCounter aria-label="Guests" size={size} defaultValue={2} />)
  })

  test.each([
    ["at its min, with a max and a name", { defaultValue: 0, max: 4, name: "guests" }],
    ["at its max", { defaultValue: 4, max: 4 }],
    ["disabled", { defaultValue: 1, disabled: true, name: "guests" }],
    ["read only", { defaultValue: 3, readOnly: true }],
    ["invalid, decimal steps, a class and own labels", { defaultValue: 0.5, step: 0.5, invalid: true, class: "w-40", decrementLabel: "Bớt", incrementLabel: "Thêm" }],
    ["a value off the step snaps to it", { defaultValue: 3, step: 2, min: 0 }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await sameAsReact(<ReactCounter aria-label="Guests" id="c" {...(rest as object)} className={className as string | undefined} />)
  })
})
