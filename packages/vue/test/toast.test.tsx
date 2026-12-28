import { afterEach, describe, expect, test, vi } from "vitest"
import { h, nextTick } from "vue"
import { flushPromises, mount } from "@vue/test-utils"

import * as RT from "@/registry/werewolf/ui/toast"
import * as VT from "@/registry/werewolf/vue/ui/toast"
import { expectClientParity } from "./helpers/parity"

// React's primitive marks parts by its own attribute names; the live regions that read a toast out come and go on a
// timer. Neither is part of what the two must share.
const IGNORE = /^(?:style|data-[a-z]*-?toast-announce-[\w-]+|data-stack-[\w-]+)$/
const noLiveRegions = (html: string) => html.replace(/<span role="status"[^>]*>[^<]*<\/span>/g, "")
const compare = { ignore: IGNORE, normalize: noLiveRegions }

afterEach(() => {
  VT.toast.dismiss()
  document.body.innerHTML = ""
})

describe("Toast", () => {
  for (const variant of ["default", "success", "danger", "warning", "info"] as const)
    test(variant, async () => {
      await expectClientParity(
        <RT.Toaster>
          <RT.Toast open duration={Infinity} variant={variant} title="Saved" description="All good." action={<RT.ToastAction altText="Undo from History">Undo</RT.ToastAction>} />
        </RT.Toaster>,
        VT.Toaster,
        {},
        {
          default: () =>
            h(VT.Toast, { open: true, duration: Infinity, variant, title: "Saved", description: "All good." }, { action: () => h(VT.ToastAction, { altText: "Undo from History" }, () => "Undo") }),
        },
        compare,
      )
    })
  for (const position of RT.TOAST_POSITIONS)
    for (const stack of [true, false])
      test(`${position}, ${stack ? "stacked" : "column"}, not dismissible`, async () => {
        await expectClientParity(
          <RT.Toaster position={position} stack={stack} labels={{ region: "Thông báo", dismiss: "Đóng" }}>
            <RT.Toast open duration={Infinity} title="One" />
            <RT.Toast open duration={Infinity} title="Two" dismissible={false} />
          </RT.Toaster>,
          VT.Toaster,
          { position, stack, labels: { region: "Thông báo", dismiss: "Đóng" } },
          {
            default: () => [
              h(VT.Toast, { open: true, duration: Infinity, title: "One" }),
              h(VT.Toast, { open: true, duration: Infinity, title: "Two", dismissible: false }),
            ],
          },
          compare,
        )
      })
})

describe("toast()", () => {
  test("shows, replaces by id and dismisses", async () => {
    const wrapper = mount(VT.Toaster, { attachTo: document.body })
    VT.toast({ id: "saved", title: "Saved", duration: Infinity })
    await flushPromises()
    VT.toast({ id: "saved", title: "Saved again", duration: Infinity })
    VT.toast({ title: "Elsewhere", position: "top-center", duration: Infinity })
    await flushPromises()
    const titles = () => [...document.querySelectorAll('[data-slot="toast"][data-state="open"] [data-slot="toast-title"]')].map((el) => el.textContent)
    // The top-center list comes before the bottom-right one in the page.
    expect(titles()).toEqual(["Elsewhere", "Saved again"])
    expect(document.querySelectorAll('[data-slot="toast-viewport"]')).toHaveLength(2)
    VT.toast.dismiss("saved")
    await flushPromises()
    expect(titles()).toEqual(["Elsewhere"])
    wrapper.unmount()
  })
  test("only the first Toaster shows them", async () => {
    const first = mount(VT.Toaster, { attachTo: document.body })
    const second = mount(VT.Toaster, { attachTo: document.body })
    VT.toast({ title: "Once", duration: Infinity })
    await flushPromises()
    expect(document.querySelectorAll('[data-slot="toast"]')).toHaveLength(1)
    first.unmount()
    second.unmount()
  })
  test("other attributes and listeners reach every list", async () => {
    const warn = vi.spyOn(console, "warn")
    const onClick = vi.fn()
    const onPointerenter = vi.fn()
    const wrapper = mount(VT.Toaster, { attrs: { style: "margin-bottom: 4px", "data-testid": "list", onClick, onPointerenter }, attachTo: document.body })
    VT.toast({ title: "Saved", duration: Infinity })
    VT.toast({ title: "Elsewhere", position: "top-center", duration: Infinity })
    await flushPromises()
    const lists = [...document.querySelectorAll<HTMLElement>('[data-slot="toast-viewport"]')]
    expect(lists).toHaveLength(2)
    for (const list of lists) expect([list.style.marginBottom, list.dataset.testid]).toEqual(["4px", "list"])
    expect(document.querySelectorAll('[data-testid="list"]')).toHaveLength(2)
    lists[0]!.click()
    lists[0]!.dispatchEvent(new Event("pointerenter"))
    await nextTick()
    expect(onClick).toHaveBeenCalledOnce()
    expect(onPointerenter).toHaveBeenCalledOnce()
    expect(lists[0]!.dataset.expanded).toBe("true")
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
    wrapper.unmount()
  })
  test("the action closes the toast", async () => {
    const wrapper = mount(VT.Toaster, { attachTo: document.body })
    const onUndo = vi.fn()
    VT.toast({ title: "Deleted", duration: Infinity, action: () => h(VT.ToastAction, { altText: "Undo", onClick: onUndo }, () => "Undo") })
    await flushPromises()
    document.querySelector<HTMLButtonElement>('[data-slot="toast-action"]')!.click()
    await flushPromises()
    expect(onUndo).toHaveBeenCalledOnce()
    expect(document.querySelector('[data-slot="toast"][data-state="open"]')).toBeNull()
    wrapper.unmount()
  })
})

describe("timing", () => {
  test("closes after its duration, and waits while the pointer is over the toasts", async () => {
    vi.useFakeTimers()
    const wrapper = mount(VT.Toaster, {
      slots: { default: () => h(VT.Toast, { title: "Saved", duration: 1000 }) },
      attachTo: document.body,
    })
    await nextTick()
    const list = document.querySelector<HTMLElement>('[data-slot="toast-viewport"]')!
    vi.advanceTimersByTime(400)
    list.dispatchEvent(new Event("pointerenter"))
    await nextTick()
    vi.advanceTimersByTime(2000)
    expect(document.querySelector('[data-slot="toast"]')).not.toBeNull()
    list.dispatchEvent(new Event("pointerleave"))
    await nextTick()
    vi.advanceTimersByTime(700)
    await nextTick()
    expect(document.querySelector('[data-slot="toast"]')).toBeNull()
    wrapper.unmount()
    vi.useRealTimers()
  })
  test("Escape closes the focused toast and the close button closes it too", async () => {
    const wrapper = mount(VT.Toaster, {
      slots: { default: () => [h(VT.Toast, { title: "A", duration: Infinity }), h(VT.Toast, { title: "B", duration: Infinity })] },
      attachTo: document.body,
    })
    await nextTick()
    const [a, b] = document.querySelectorAll<HTMLElement>('[data-slot="toast"]')
    a.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    b.querySelector<HTMLButtonElement>('[data-slot="toast-close"]')!.click()
    await flushPromises()
    expect(document.querySelectorAll('[data-slot="toast"]')).toHaveLength(0)
    wrapper.unmount()
  })
  test("reads the toast out once, with the action's altText", async () => {
    const wrapper = mount(VT.Toaster, {
      slots: { default: () => h(VT.Toast, { title: "Deleted", duration: Infinity }, { action: () => h(VT.ToastAction, { altText: "Undo from History" }, () => "Undo") }) },
      attachTo: document.body,
    })
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(document.querySelector('[role="status"]')?.textContent).toBe("Notifications DeletedUndo from History")
    wrapper.unmount()
  })
})

// A browser shows no focus ring for the focus a press leaves behind, and jsdom cannot tell the two apart.
function focusFromAPress() {
  const matches = Element.prototype.matches
  vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector: string) {
    return selector === ":focus-visible" ? false : matches.call(this, selector)
  })
}

describe("what holds a toast", () => {
  const open = () => document.querySelectorAll('[data-slot="toast"][data-state="open"]').length
  const list = () => document.querySelector<HTMLElement>('[data-slot="toast-viewport"]')!
  const fire = (target: Element, type: string) => target.dispatchEvent(new MouseEvent(type, { bubbles: !/enter|leave/.test(type) }))
  const showToast = async () => {
    VT.toast({ title: "Saved", duration: 1000 })
    await flushPromises()
  }

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  test("the next toast leaves after Dismiss was pressed with the pointer on the toast", async () => {
    vi.useFakeTimers()
    const wrapper = mount(VT.Toaster, { attachTo: document.body })
    await showToast()
    const close = document.querySelector<HTMLButtonElement>('[data-slot="toast-close"]')!
    focusFromAPress()
    fire(list(), "pointerenter")
    fire(close, "pointermove")
    await nextTick()
    close.focus()
    close.click()
    await nextTick()
    fire(list(), "pointerleave")
    await nextTick()
    await showToast()
    vi.advanceTimersByTime(1100)
    await nextTick()
    expect(open()).toBe(0)
    wrapper.unmount()
  })

  test("focus left by a press does not hold a toast, keyboard focus does", async () => {
    vi.useFakeTimers()
    const wrapper = mount(VT.Toaster, { attachTo: document.body })
    await showToast()
    document.querySelector<HTMLElement>('[data-slot="toast"]')!.focus()
    await nextTick()
    vi.advanceTimersByTime(1100)
    await nextTick()
    expect(open()).toBe(1)
    ;(document.activeElement as HTMLElement).blur()
    focusFromAPress()
    await nextTick()
    document.querySelector<HTMLElement>('[data-slot="toast"]')!.focus()
    await nextTick()
    vi.advanceTimersByTime(1100)
    await nextTick()
    expect(open()).toBe(0)
    wrapper.unmount()
  })

  test("a lost window focus holds a top page, not a framed one", async () => {
    vi.useFakeTimers()
    const wrapper = mount(VT.Toaster, { attachTo: document.body })
    await showToast()
    window.dispatchEvent(new Event("blur"))
    await nextTick()
    vi.advanceTimersByTime(1100)
    await nextTick()
    expect(open()).toBe(1)
    window.dispatchEvent(new Event("focus"))
    await nextTick()
    vi.spyOn(window, "parent", "get").mockReturnValue({} as Window)
    window.dispatchEvent(new Event("blur"))
    await nextTick()
    vi.advanceTimersByTime(1100)
    await nextTick()
    expect(open()).toBe(0)
    wrapper.unmount()
  })
})
