import { afterEach, expect, test } from "vitest"
import { h, nextTick, ref } from "vue"
import { mount, type VueWrapper } from "@vue/test-utils"

import { MarkSwap } from "@/registry/werewolf/vue/lib/mark-swap"
import { Composer } from "@/registry/werewolf/vue/ui/composer"
import { Input } from "@/registry/werewolf/vue/ui/input"
import { ToolCall } from "@/registry/werewolf/vue/ui/tool-call"

let wrapper: VueWrapper | undefined
afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
})
const show = (render: () => unknown) => (wrapper = mount({ render } as never, { attachTo: document.body }))
const marks = () => [...document.querySelectorAll<HTMLElement>('[data-slot="mark"]')]

test("the old mark stays in the cell with what it last showed, and a return reuses it", async () => {
  const state = ref({ mark: "a", text: "A1" })
  show(() => h(MarkSwap, { mark: state.value.mark }, () => state.value.text))
  const first = marks()[0]
  expect(first.hasAttribute("data-initial")).toBe(true)
  state.value = { mark: "a", text: "A2" }
  await nextTick()
  state.value = { mark: "b", text: "B" }
  await nextTick()
  expect(marks().map((mark) => mark.textContent)).toEqual(["A2", "B"])
  expect(first.hasAttribute("inert")).toBe(true)
  state.value = { mark: "a", text: "A3" }
  await nextTick()
  expect(marks()[0]).toBe(first)
  expect(marks().map((mark) => mark.textContent)).toEqual(["A3", "B"])
  expect(first.hasAttribute("data-current")).toBe(true)
})

test("ToolCall swaps the spinner for the check in one cell", async () => {
  const status = ref<"running" | "success">("running")
  show(() => h(ToolCall, { title: "Search", status: status.value }))
  status.value = "success"
  await nextTick()
  expect(marks()).toHaveLength(2)
  expect(marks()[0].querySelector('[data-slot="spinner"]')).not.toBeNull()
  expect(marks()[1].hasAttribute("data-current")).toBe(true)
})

test("Composer: Send and Stop are one button, and stopping never sends", async () => {
  const pending = ref(false)
  const sent: string[] = []
  show(() =>
    h(Composer, {
      label: "Message",
      value: "Hi",
      pending: pending.value,
      onStop: () => (pending.value = false),
      onSubmit: (text: string) => {
        sent.push(text)
        pending.value = true
      },
    } as never),
  )
  const button = document.querySelector<HTMLButtonElement>('button[aria-label="Send"]')!
  button.click()
  await nextTick()
  expect(sent).toEqual(["Hi"])
  expect(button.getAttribute("aria-label")).toBe("Stop")
  button.focus()
  button.click()
  await nextTick()
  await nextTick()
  expect(sent).toEqual(["Hi"])
  expect(button.getAttribute("aria-label")).toBe("Send")
  expect(document.activeElement).toBe(button)
})

test("Input keeps the clear button's space while empty", async () => {
  const value = ref("")
  show(() =>
    h(Input, {
      clearable: true,
      modelValue: value.value,
      "aria-label": "Search",
    }),
  )
  const slot = document.querySelector('[data-slot="input-clear-slot"]')!
  expect(slot.hasAttribute("inert")).toBe(true)
  value.value = "wolf"
  await nextTick()
  expect(slot.hasAttribute("inert")).toBe(false)
})
