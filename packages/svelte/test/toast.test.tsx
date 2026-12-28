import { afterEach, describe, expect, test, vi } from "vitest"
import { flushSync, tick } from "svelte"

import * as RT from "@/registry/werewolf/ui/toast"
import { toast } from "@/registry/werewolf/svelte/ui/toast"
import { expectClientParity, mountSvelte, sv, ui } from "./helpers/parity"

// React's primitive marks parts by its own attribute names; the live regions that read a toast out come and go on a
// timer. Neither is part of what the two must share.
const IGNORE = /^(?:style|data-[a-z]*-?toast-announce-[\w-]+|data-stack-[\w-]+)$/
const noLiveRegions = (html: string) => html.replace(/<span role="status"[^>]*>[^<]*<\/span>/g, "")
const compare = { ignore: IGNORE, normalize: noLiveRegions }
const imports = ui("toast", "Toaster", "Toast", "ToastAction", "toast")
const settle = async () => {
  flushSync()
  await tick()
  await new Promise((resolve) => setTimeout(resolve, 0))
  flushSync()
}

afterEach(() => {
  toast.dismiss()
  document.body.innerHTML = ""
})

describe("Toast", () => {
  for (const variant of ["default", "success", "danger", "warning", "info"] as const)
    test(variant, async () => {
      await expectClientParity(
        <RT.Toaster>
          <RT.Toast open duration={Infinity} variant={variant} title="Saved" description="All good." action={<RT.ToastAction altText="Undo from History">Undo</RT.ToastAction>} />
        </RT.Toaster>,
        sv(
          imports,
          `<Toaster><Toast open duration={Infinity} variant="${variant}" title="Saved" description="All good.">{#snippet action()}<ToastAction altText="Undo from History">Undo</ToastAction>{/snippet}</Toast></Toaster>`,
        ),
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
          sv(
            imports,
            `<Toaster position="${position}" stack={${stack}} labels={{ region: "Thông báo", dismiss: "Đóng" }}><Toast open duration={Infinity} title="One" /><Toast open duration={Infinity} title="Two" dismissible={false} /></Toaster>`,
          ),
          compare,
        )
      })
})

describe("toast()", () => {
  const titles = () => [...document.querySelectorAll('[data-slot="toast"][data-state="open"] [data-slot="toast-title"]')].map((el) => el.textContent)

  test("shows, replaces by id and dismisses", async () => {
    const { destroy } = await mountSvelte(sv(imports, `<Toaster />`))
    await settle()
    toast({ id: "saved", title: "Saved", duration: Infinity })
    await settle()
    toast({ id: "saved", title: "Saved again", duration: Infinity })
    toast({ title: "Elsewhere", position: "top-center", duration: Infinity })
    await settle()
    // The top-center list comes before the bottom-right one in the page.
    expect(titles()).toEqual(["Elsewhere", "Saved again"])
    expect(document.querySelectorAll('[data-slot="toast-viewport"]')).toHaveLength(2)
    toast.dismiss("saved")
    await settle()
    expect(titles()).toEqual(["Elsewhere"])
    destroy()
  })

  test("only the first Toaster shows them", async () => {
    const first = await mountSvelte(sv(imports, `<Toaster />`))
    const second = await mountSvelte(sv(imports, `<Toaster />`))
    await settle()
    toast({ title: "Once", duration: Infinity })
    await settle()
    expect(document.querySelectorAll('[data-slot="toast"]')).toHaveLength(1)
    first.destroy()
    second.destroy()
  })

  test("other attributes and listeners reach every list", async () => {
    const onClick = vi.fn()
    const onPointerenter = vi.fn()
    const { destroy } = await mountSvelte(
      sv(imports, `<Toaster style="margin-bottom: 4px" data-testid="list" onclick={p.onClick} onpointerenter={p.onPointerenter} />`, `let p = $props()`),
      { onClick, onPointerenter },
    )
    await settle()
    toast({ title: "Saved", duration: Infinity })
    toast({ title: "Elsewhere", position: "top-center", duration: Infinity })
    await settle()
    const lists = [...document.querySelectorAll<HTMLElement>('[data-slot="toast-viewport"]')]
    expect(lists).toHaveLength(2)
    for (const list of lists) expect([list.style.marginBottom, list.dataset.testid]).toEqual(["4px", "list"])
    lists[0]!.click()
    lists[0]!.dispatchEvent(new Event("pointerenter"))
    await settle()
    expect(onClick).toHaveBeenCalledOnce()
    expect(onPointerenter).toHaveBeenCalledOnce()
    expect(lists[0]!.dataset.expanded).toBe("true")
    destroy()
  })

  test("the action, a snippet, closes the toast", async () => {
    const onUndo = vi.fn()
    const { destroy } = await mountSvelte(
      sv(
        imports,
        `{#snippet undo()}<ToastAction altText="Undo" onclick={p.onUndo}>Undo</ToastAction>{/snippet}<Toaster /><button onclick={() => toast({ title: "Deleted", duration: Infinity, action: undo })}>Delete</button>`,
        `let p = $props()`,
      ),
      { onUndo },
    )
    await settle()
    document.querySelector<HTMLButtonElement>("button")!.click()
    await settle()
    document.querySelector<HTMLButtonElement>('[data-slot="toast-action"]')!.click()
    await settle()
    expect(onUndo).toHaveBeenCalledOnce()
    expect(document.querySelector('[data-slot="toast"][data-state="open"]')).toBeNull()
    destroy()
  })
})

describe("timing", () => {
  test("closes after its duration, and waits while the pointer is over the toasts", async () => {
    vi.useFakeTimers()
    const { destroy } = await mountSvelte(sv(imports, `<Toaster><Toast title="Saved" duration={1000} /></Toaster>`))
    flushSync()
    const list = document.querySelector<HTMLElement>('[data-slot="toast-viewport"]')!
    vi.advanceTimersByTime(400)
    list.dispatchEvent(new Event("pointerenter"))
    flushSync()
    vi.advanceTimersByTime(2000)
    expect(document.querySelector('[data-slot="toast"]')).not.toBeNull()
    list.dispatchEvent(new Event("pointerleave"))
    flushSync()
    vi.advanceTimersByTime(700)
    flushSync()
    expect(document.querySelector('[data-slot="toast"]')).toBeNull()
    destroy()
    vi.useRealTimers()
  })

  test("Escape closes the focused toast and the close button closes it too", async () => {
    const { destroy } = await mountSvelte(sv(imports, `<Toaster><Toast title="A" duration={Infinity} /><Toast title="B" duration={Infinity} /></Toaster>`))
    const [a, b] = document.querySelectorAll<HTMLElement>('[data-slot="toast"]')
    a.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    b.querySelector<HTMLButtonElement>('[data-slot="toast-close"]')!.click()
    await settle()
    expect(document.querySelectorAll('[data-slot="toast"]')).toHaveLength(0)
    destroy()
  })

  test("reads the toast out once, with the action's altText", async () => {
    const { destroy } = await mountSvelte(
      sv(imports, `<Toaster><Toast title="Deleted" duration={Infinity}>{#snippet action()}<ToastAction altText="Undo from History">Undo</ToastAction>{/snippet}</Toast></Toaster>`),
    )
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(document.querySelector('[role="status"]')?.textContent).toBe("Notifications DeletedUndo from History")
    destroy()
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
    toast({ title: "Saved", duration: 1000 })
    await tick()
  }

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  test("the next toast leaves after Dismiss was pressed with the pointer on the toast", async () => {
    vi.useFakeTimers()
    const { destroy } = await mountSvelte(sv(imports, `<Toaster />`))
    flushSync()
    await showToast()
    const close = document.querySelector<HTMLButtonElement>('[data-slot="toast-close"]')!
    focusFromAPress()
    fire(list(), "pointerenter")
    fire(close, "pointermove")
    flushSync()
    await tick()
    close.focus()
    close.click()
    flushSync()
    await tick()
    fire(list(), "pointerleave")
    flushSync()
    await tick()
    await showToast()
    vi.advanceTimersByTime(1100)
    await tick()
    expect(open()).toBe(0)
    destroy()
  })

  test("focus left by a press does not hold a toast, keyboard focus does", async () => {
    vi.useFakeTimers()
    const { destroy } = await mountSvelte(sv(imports, `<Toaster />`))
    flushSync()
    await showToast()
    document.querySelector<HTMLElement>('[data-slot="toast"]')!.focus()
    flushSync()
    await tick()
    vi.advanceTimersByTime(1100)
    await tick()
    expect(open()).toBe(1)
    ;(document.activeElement as HTMLElement).blur()
    focusFromAPress()
    flushSync()
    await tick()
    document.querySelector<HTMLElement>('[data-slot="toast"]')!.focus()
    flushSync()
    await tick()
    vi.advanceTimersByTime(1100)
    await tick()
    expect(open()).toBe(0)
    destroy()
  })

  test("a lost window focus holds a top page, not a framed one", async () => {
    vi.useFakeTimers()
    const { destroy } = await mountSvelte(sv(imports, `<Toaster />`))
    flushSync()
    await showToast()
    window.dispatchEvent(new Event("blur"))
    flushSync()
    await tick()
    vi.advanceTimersByTime(1100)
    await tick()
    expect(open()).toBe(1)
    window.dispatchEvent(new Event("focus"))
    flushSync()
    await tick()
    vi.spyOn(window, "parent", "get").mockReturnValue({} as Window)
    window.dispatchEvent(new Event("blur"))
    flushSync()
    await tick()
    vi.advanceTimersByTime(1100)
    await tick()
    expect(open()).toBe(0)
    destroy()
  })
})
