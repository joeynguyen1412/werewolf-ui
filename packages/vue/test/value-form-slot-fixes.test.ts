import { mount } from "@vue/test-utils"
import { afterEach, expect, test, vi } from "vitest"
import { h, nextTick, ref, type Component } from "vue"

import { Checkbox } from "@/registry/werewolf/vue/ui/checkbox"
import { Command, CommandItem } from "@/registry/werewolf/vue/ui/command"
import { Composer } from "@/registry/werewolf/vue/ui/composer"
import { ConversationListItem } from "@/registry/werewolf/vue/ui/conversation-list"
import { Input } from "@/registry/werewolf/vue/ui/input"
import { Label } from "@/registry/werewolf/vue/ui/label"
import { MessageBubble } from "@/registry/werewolf/vue/ui/message-bubble"
import { MessageList } from "@/registry/werewolf/vue/ui/message-list"
import { NumberInput } from "@/registry/werewolf/vue/ui/number-input"
import { Progress } from "@/registry/werewolf/vue/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/vue/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/vue/ui/select"
import { Separator } from "@/registry/werewolf/vue/ui/separator"
import { Switch } from "@/registry/werewolf/vue/ui/switch"
import { Textarea } from "@/registry/werewolf/vue/ui/textarea"
import { TimePicker } from "@/registry/werewolf/vue/ui/time-picker"
import { TimelineItem } from "@/registry/werewolf/vue/ui/timeline"
import { Tokenizer } from "@/registry/werewolf/vue/ui/tokenizer"

const wait = () => new Promise((resolve) => setTimeout(resolve, 20))
let unmount: (() => void) | undefined
afterEach(() => {
  unmount?.()
  unmount = undefined
  document.body.innerHTML = ""
})
function show(render: () => unknown) {
  const wrapper = mount({ render }, { attachTo: document.body })
  unmount = () => wrapper.unmount()
  return document.body
}

async function type(field: HTMLInputElement | HTMLTextAreaElement, text: string, key?: string) {
  field.focus()
  field.value = text
  field.dispatchEvent(new Event("input", { bubbles: true }))
  if (key) field.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }))
  field.blur()
  await nextTick()
}
const field = (host: HTMLElement) => host.querySelector<HTMLInputElement | HTMLTextAreaElement>("input:not([type=hidden]), textarea")!
const text = (host: HTMLElement) => field(host).value
const press = async (selector: string, words?: string) => {
  // reka-ui imports the popover on its first open, which reads files on Node 20 and can take longer than one wait.
  const target = await vi.waitFor(() => {
    const found = [...document.querySelectorAll<HTMLElement>(selector)].find((element) => !words || element.textContent?.trim() === words)
    if (!found) throw new Error(`Nothing to press: ${selector} ${words ?? ""}`)
    return found
  })
  target.click()
  await wait()
}

test.each([
  ["NumberInput", NumberInput, "value", (host: HTMLElement) => type(field(host), "7", "Enter"), text, ""],
  ["Composer", Composer, "value", (host: HTMLElement) => type(field(host), "hi"), text, ""],
  ["Tokenizer", Tokenizer, "value", (host: HTMLElement) => type(field(host), "a", "Enter"), (host: HTMLElement) => host.querySelectorAll('[data-slot="token"]').length, 0],
  [
    "TimePicker",
    TimePicker,
    "value",
    async () => {
      await press("button")
      await press('[data-slot="hour"] [role="option"]', "09")
      await press('[data-slot="minute"] [role="option"]', "15")
    },
    (host: HTMLElement) => host.querySelector("button")!.textContent!.trim(),
    "Pick a time",
  ],
] as [string, Component, string, (host: HTMLElement) => Promise<void>, (host: HTMLElement) => unknown, unknown][])(
  "%s is empty again when the app sets its value back to undefined",
  async (_, component, name, pick, read, empty) => {
    const value = ref<unknown>()
    const host = show(() => h(component, { "aria-label": "x", label: "x", [name]: value.value, [`onUpdate:${name}`]: (next: unknown) => (value.value = next) }))
    expect(read(host)).toBe(empty)
    await pick(host)
    expect(value.value).toBeDefined()
    expect(read(host)).not.toBe(empty)
    value.value = undefined
    await wait()
    expect(read(host)).toBe(empty)
  },
)

test("Command shows an empty search when the app sets it back to undefined", async () => {
  const search = ref<string>()
  const host = show(() => h(Command, { label: "x", search: search.value, "onUpdate:search": (next: string) => (search.value = next) }, () => h(CommandItem, { value: "a" }, () => "a")))
  await type(field(host), "zz")
  search.value = undefined
  await wait()
  expect(text(host)).toBe("")
})

const options = (words: string[]) => [
  h(SelectTrigger, { "aria-label": "Pick" }, () => h(SelectValue, { placeholder: "Pick" })),
  h(SelectContent, null, () => words.map((word, index) => h(SelectItem, { key: index, value: String(index + 1) }, () => word))),
]

test("the Select trigger shows the new words of the picked option", async () => {
  const words = ref(["One", "Two"])
  const host = show(() => h(Select, { defaultValue: "2" }, () => options(words.value)))
  await wait()
  expect(host.querySelector('[data-slot="select-value"]')!.textContent).toBe("Two")
  words.value = ["Một", "Hai"]
  await wait()
  expect(host.querySelector('[data-slot="select-value"]')!.textContent).toBe("Hai")
})

const controls = () => [
  h(Checkbox, { name: "check", value: "on", defaultChecked: true, ariaLabel: "a", "aria-label": "a" }),
  h(Switch, { name: "switch", value: "on", "aria-label": "b" }),
  h(RadioGroup, { name: "radio", defaultValue: "a", "aria-label": "c" }, () => ["a", "b"].map((value) => h(RadioGroupItem, { value, "aria-label": value }))),
  h(Select, { name: "select", defaultValue: "2" }, () => options(["One", "Two"])),
]
const submitted = (host: HTMLElement) => Object.fromEntries(new FormData(host.querySelector("form")!))
const start = { check: "on", radio: "a", select: "2" }

test("a form reset puts the controls back to what they started with, and submits that", async () => {
  const host = show(() => h("form", null, controls()))
  await wait()
  expect(submitted(host)).toEqual(start)
  await press('[data-slot="checkbox"]')
  await press('[data-slot="switch"]')
  await press('[data-slot="radio-group-item"][value="b"]')
  expect(submitted(host)).toEqual({ switch: "on", radio: "b", select: "2" })
  host.querySelector("form")!.reset()
  await wait()
  expect(submitted(host)).toEqual(start)
  expect(host.querySelector('[data-slot="checkbox"]')!.getAttribute("aria-checked")).toBe("true")
  expect(host.querySelector('[data-slot="switch"]')!.getAttribute("aria-checked")).toBe("false")
  expect(host.querySelector('[data-slot="radio-group-item"][value="a"]')!.getAttribute("aria-checked")).toBe("true")
  // A second reset with nothing changed leaves the same.
  host.querySelector("form")!.reset()
  await wait()
  expect(submitted(host)).toEqual(start)
})

test("a form reset takes a bound Select back to its first value", async () => {
  const value = ref<string | undefined>("1")
  const host = show(() => h("form", null, h(Select, { name: "select", value: value.value, "onUpdate:value": (next?: string) => (value.value = next) }, () => options(["One", "Two"]))))
  await wait()
  value.value = "2"
  await wait()
  expect(submitted(host)).toEqual({ select: "2" })
  host.querySelector("form")!.reset()
  await wait()
  expect(value.value).toBe("1")
  expect(submitted(host)).toEqual({ select: "1" })
  expect(host.querySelector('[data-slot="select-value"]')!.textContent).toBe("One")
})

test.each([
  ["Input", Input],
  ["Textarea", Textarea],
] as [string, Component][])("a form reset takes %s back to its first text, and submits that", async (_, component) => {
  const model = ref("first")
  const host = show(() =>
    h("form", null, [
      h(component, { name: "own", defaultValue: "start", "aria-label": "a" }),
      h(component, { name: "bound", "aria-label": "b", modelValue: model.value, "onUpdate:modelValue": (next: string) => (model.value = next) }),
    ]),
  )
  const fields = [...host.querySelectorAll<HTMLInputElement>("input, textarea")]
  for (const each of fields) await type(each, "typed")
  expect(submitted(host)).toEqual({ own: "typed", bound: "typed" })
  host.querySelector("form")!.reset()
  await wait()
  expect(submitted(host)).toEqual({ own: "start", bound: "first" })
  expect(fields.map((each) => each.value)).toEqual(["start", "first"])
  expect(model.value).toBe("first")
})

const word = () => "words"
test.each([
  ["TimelineItem title", TimelineItem, {}, "title", '[data-slot="timeline-title"]'],
  ["TimelineItem time", TimelineItem, {}, "time", '[data-slot="timeline-time"]'],
  ["TimelineItem icon", TimelineItem, {}, "icon", '[data-marker="icon"]'],
  ["Label tooltip", Label, { tooltipLabel: "More" }, "tooltip", '[data-slot="label-info"]'],
  ["Separator label", Separator, {}, "label", '[data-slot="separator-label"]'],
  ["Progress label", Progress, { value: 1 }, "label", '[data-slot="progress-label"]'],
  ["ConversationListItem time", ConversationListItem, { title: "x" }, "time", '[data-slot="conversation-list-time"]'],
  ["MessageBubble author", MessageBubble, {}, "author", '[data-slot="message-bubble-author"]'],
  ["MessageBubble time", MessageBubble, {}, "time", '[data-slot="message-bubble-footer"] time'],
  ["NumberInput leading text", NumberInput, {}, "leading-text", '[data-slot="number-input-leading"]'],
  ["Checkbox label", Checkbox, {}, "label", "label"],
  ["Switch label", Switch, {}, "label", "label"],
] as [string, Component, object, string, string][])("the %s slot can come and go", async (_, component, props, slot, selector) => {
  const on = ref(false)
  const host = show(() => h(component, props, on.value ? { [slot]: word } : {}))
  expect(host.querySelector(selector)).toBeNull()
  on.value = true
  await wait()
  expect(host.querySelector(selector)).not.toBeNull()
  on.value = false
  await wait()
  expect(host.querySelector(selector)).toBeNull()
})

test("MessageList draws the typing avatar it is given now", async () => {
  const name = ref("Ann")
  const host = show(() => {
    const now = name.value
    return h(MessageList as Component, { label: "Chat", typing: true }, { default: () => [], "typing-avatar": () => h("i", { class: "face" }, now) })
  })
  await wait()
  const face = () => host.querySelector(".face")!.textContent
  expect(face()).toBe("Ann")
  name.value = "Bo"
  await wait()
  expect(face()).toBe("Bo")
})
