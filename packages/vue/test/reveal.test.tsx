import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { h, nextTick, ref } from "vue"
import { mount, type VueWrapper } from "@vue/test-utils"

import { Reveal } from "@/registry/werewolf/vue/lib/reveal"
import { Field, FieldError, FieldLabel } from "@/registry/werewolf/vue/ui/field"
import { FileUpload } from "@/registry/werewolf/vue/ui/file-upload"

let wrapper: VueWrapper | undefined
beforeEach(() => {
  // jsdom runs no animations: say every closing Reveal has one, and end it by hand.
  const real = window.getComputedStyle.bind(window)
  vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
    const style = real(element, pseudo)
    if (!(element as HTMLElement).className?.includes?.("animate-exit-collapse")) return style
    return new Proxy(style, {
      get: (target, key) => (key === "animationName" ? "werewolf-exit-collapse" : Reflect.get(target, key)),
    })
  })
})
afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.restoreAllMocks()
})
const show = (render: () => unknown) => (wrapper = mount({ render } as never, { attachTo: document.body }))
const slots = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)]
const settle = async () => {
  for (let i = 0; i < 4; i++) await nextTick()
}
const end = async (element: Element) => {
  element.dispatchEvent(new Event("animationend", { bubbles: true }))
  await settle()
}

test("Reveal shows at once when open at first, and closes with what it last showed", async () => {
  const open = ref(true)
  const text = ref("Hello")
  const closed = vi.fn()
  show(() => h(Reveal, { open: open.value, onClosed: closed }, () => text.value))
  const element = slots("reveal")[0]
  expect(element.hasAttribute("data-initial")).toBe(true)
  open.value = false
  text.value = ""
  await settle()
  expect(element.textContent).toBe("Hello")
  expect(element.hasAttribute("inert")).toBe(true)
  await end(element)
  expect(slots("reveal")).toHaveLength(0)
  expect(closed).toHaveBeenCalledTimes(1)
})

test("FileUpload keeps a removed row in its place until it has closed", async () => {
  const files = ["a", "b", "c"].map((id) => ({
    id,
    name: `${id}.pdf`,
    size: 1024,
  }))
  show(() => h(FileUpload, { defaultValue: files } as never))
  await settle()
  expect(slots("file-upload-row").every((row) => row.hasAttribute("data-initial"))).toBe(true)
  slots("file-upload-remove")[1].click()
  await settle()
  expect(slots("file-upload-row").map((row) => row.dataset.state)).toEqual(["open", "closed", "open"])
  await end(slots("file-upload-row")[1])
  expect(slots("file-upload-name").map((name) => name.textContent)).toEqual(["a.pdf", "c.pdf"])
  slots("file-upload-remove")[0].click()
  slots("file-upload-remove")[1].click()
  await settle()
  await end(slots("file-upload-list")[0].closest('[data-slot="reveal"]')!)
  expect(slots("file-upload-row")).toHaveLength(0)
})

test("FieldError opens its space for an error that comes later, and closes with its words", async () => {
  const error = ref("")
  show(() => h(Field, null, () => [h(FieldLabel, null, () => "Email"), h(FieldError, null, () => error.value)]))
  await settle()
  expect(slots("field-error")).toHaveLength(0)
  error.value = "Enter an email"
  await settle()
  expect(slots("reveal")[0].hasAttribute("data-initial")).toBe(false)
  error.value = ""
  await settle()
  expect(slots("field-error")[0].textContent).toBe("Enter an email")
  await end(slots("reveal")[0])
  expect(slots("field-error")).toHaveLength(0)
})
