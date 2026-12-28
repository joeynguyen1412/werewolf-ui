// @vitest-environment jsdom
// Markup, the toast() helper, the timer and token bindings in jsdom.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/toast.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Toast,
  ToastAction,
  Toaster,
  toast,
  toastClassName,
  toastCloseClassName,
  toastDescriptionClassName,
  toastIconVariants,
  toastStackClassName,
  toastTextClassName,
  toastTitleClassName,
  toastViewportClassName,
  toastStackTopClassName,
  toastMotionClassNames,
  TOAST_POSITIONS,
} from "@/registry/werewolf/ui/toast"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const toastSpec = spec as ComponentSpec
type Variant = "default" | "success" | "danger" | "warning" | "info"
const variants = toastSpec.props.variant.values as Variant[]

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => toast.dismiss())
  await act(async () => root.unmount())
  container.remove()
  vi.useRealTimers()
})

const toasts = () => [...document.querySelectorAll('[data-slot="toast"]')] as HTMLElement[]

describe("Toaster and toast()", () => {
  test("toast() shows a toast in the corner stack and returns its id; dismiss(id) closes that one", async () => {
    await act(async () => root.render(<Toaster />))
    let first = ""
    await act(async () => {
      first = toast({ variant: "success", title: "Changes saved" })
      toast({ title: "Link copied" })
    })
    expect(toasts().map((t) => t.querySelector('[data-slot="toast-title"]')!.textContent)).toEqual(["Changes saved", "Link copied"])
    expect(document.querySelector('[data-slot="toast-viewport"]')!.parentElement!.getAttribute("aria-label")).toMatch(/^Notifications/)
    await act(async () => toast.dismiss(first))
    expect(toasts().map((t) => t.textContent)).toEqual(["Link copiedDismiss"])
  })

  test("a toast closes on its own after its duration", async () => {
    vi.useFakeTimers()
    await act(async () => root.render(<Toaster />))
    await act(async () => {
      toast({ title: "Changes saved", duration: 1000 })
    })
    expect(toasts()).toHaveLength(1)
    await act(async () => vi.advanceTimersByTime(1100))
    expect(toasts()).toHaveLength(0)
  })

  test("Dismiss closes it", async () => {
    await act(async () => root.render(<Toaster />))
    await act(async () => {
      toast({ title: "Changes saved" })
    })
    const dismiss = document.querySelector('[data-slot="toast-close"]') as HTMLButtonElement
    expect(dismiss.textContent).toBe("Dismiss")
    await act(async () => dismiss.click())
    expect(toasts()).toHaveLength(0)
  })

  test("labels name the region and every close button in the page's language", async () => {
    await act(async () =>
      root.render(
        <Toaster labels={{ region: "Thông báo", dismiss: "Đóng thông báo" }}>
          <Toast open title="Từ state" />
        </Toaster>
      )
    )
    await act(async () => {
      toast({ title: "Đã lưu thay đổi" })
    })
    expect(document.querySelector('[data-slot="toast-viewport"]')!.parentElement!.getAttribute("aria-label")).toBe("Thông báo (F8)")
    expect([...document.querySelectorAll('[data-slot="toast-close"]')].map((b) => b.textContent)).toEqual(["Đóng thông báo", "Đóng thông báo"])
  })

  test("without labels the words stay English", async () => {
    await act(async () => root.render(<Toaster />))
    await act(async () => {
      toast({ title: "Changes saved" })
    })
    expect(document.querySelector('[data-slot="toast-viewport"]')!.parentElement!.getAttribute("aria-label")).toBe("Notifications (F8)")
    expect(document.querySelector('[data-slot="toast-close"]')!.textContent).toBe("Dismiss")
  })

  test("the action runs and closes the toast; its alt text is set for screen readers", async () => {
    const undo = vi.fn()
    await act(async () => root.render(<Toaster />))
    await act(async () => {
      toast({ title: "Project archived", action: <ToastAction altText="Undo from the History panel" onClick={undo}>Undo</ToastAction> })
    })
    const action = document.querySelector('[data-slot="toast-action"]') as HTMLButtonElement
    // The primitive keeps the alt text in a data attribute next to the button, for its announcement.
    const holders = [action, action.parentElement!].flatMap((el) => [...el.attributes].map((a) => a.value))
    expect(holders).toContain("Undo from the History panel")
    await act(async () => action.click())
    expect(undo).toHaveBeenCalledOnce()
    expect(toasts()).toHaveLength(0)
  })
})

describe("Toast markup", () => {
  test.each(variants)("variant=%s: a status icon only for a status, hidden from screen readers", async (variant) => {
    await act(async () =>
      root.render(
        <Toaster>
          <Toast open variant={variant} title="Changes saved" />
        </Toaster>
      )
    )
    const icon = toasts()[0].querySelector('[data-slot="toast-icon"]')
    expect(icon === null).toBe(variant === "default")
    if (icon) expect(icon.getAttribute("aria-hidden")).toBe("true")
  })

  test("dismissible={false} drops the Dismiss button; the description is a second line", async () => {
    await act(async () =>
      root.render(
        <Toaster>
          <Toast open dismissible={false} title="Upload failed" description="The file is larger than 25 MB." />
        </Toaster>
      )
    )
    expect(toasts()[0].querySelector('[data-slot="toast-close"]')).toBeNull()
    expect(toasts()[0].querySelector('[data-slot="toast-description"]')!.textContent).toBe("The file is larger than 25 MB.")
  })

  test("the stack sits in the end corner at the bottom; a toast rises in only when motion is allowed", () => {
    expect(toastViewportClassName.split(" ")).toEqual(expect.arrayContaining(["fixed", "end-0", "bottom-0", "z-toast", "max-w-panel-md", "pb-[calc(var(--spacing-lg)+var(--spacing-safe-bottom))]"]))
    const classes = toastClassName.split(" ")
    expect(classes).toEqual(expect.arrayContaining(["starting:opacity-0", "motion-safe:starting:translate-y-full"]))
    expect(classes.filter((c) => c.includes("translate-y"))).toEqual(["motion-safe:starting:translate-y-full"])
  })

  test("it leaves to the right, the way a swipe dismisses it, and follows the finger while swiped", () => {
    const classes = toastClassName.split(" ")
    expect(classes).toEqual(expect.arrayContaining(["data-[state=closed]:animate-exit-slide-right", "data-[swipe=move]:transition-none"]))
  })
})

describe("Stack mode", () => {
  const viewport = () => document.querySelector('[data-slot="toast-viewport"]') as HTMLElement
  const titles = () => toasts().map((t) => t.querySelector('[data-slot="toast-title"]')!.textContent)
  const showFour = async () => {
    await act(async () => {
      for (const title of ["One", "Two", "Three", "Four"]) toast({ title })
    })
  }

  test("by default toasts overlap, newest in front; older ones shrink and peek out above it", async () => {
    await act(async () => root.render(<Toaster />))
    await showFour()
    expect(viewport().dataset.stack).toBe("true")
    expect(viewport().className.split(" ")).toEqual(expect.arrayContaining(toastStackClassName.split(" ")))
    expect(titles()).toEqual(["One", "Two", "Three", "Four"])
    const [one, two, three, four] = toasts()
    expect([four, three, two, one].map((t) => t.dataset.stackIndex)).toEqual(["0", "1", "2", "3"])
    // The front toast keeps no inline position, so it rises in like any toast.
    expect(four.style.translate).toBe("")
    expect(four.style.scale).toBe("")
    expect(three.style.scale).toBe("0.95")
    expect(two.style.scale).toBe("0.9")
    expect(three.style.overflow).toBe("hidden")
  })

  test("maxVisible defaults to 3; older toasts are hidden, also from assistive technology, until a newer one closes", async () => {
    await act(async () => root.render(<Toaster />))
    await showFour()
    const hidden = () => toasts().filter((t) => t.style.visibility === "hidden").map((t) => t.textContent?.replace("Dismiss", ""))
    expect(hidden()).toEqual(["One"])
    await act(async () => (toasts()[3].querySelector('[data-slot="toast-close"]') as HTMLButtonElement).click())
    expect(titles()).toEqual(["One", "Two", "Three"])
    expect(hidden()).toEqual([])
  })

  test("maxVisible sets how many show at once", async () => {
    await act(async () => root.render(<Toaster maxVisible={2} />))
    await showFour()
    expect(toasts().map((t) => t.dataset.stackHidden !== undefined)).toEqual([true, true, false, false])
  })

  test("it spreads out on hover and while focus is in it, and closes up again after", async () => {
    await act(async () => root.render(<Toaster />))
    await showFour()
    const three = toasts()[2]
    expect(viewport().dataset.expanded).toBeUndefined()
    await act(async () => viewport().dispatchEvent(new MouseEvent("pointerenter")))
    expect(viewport().dataset.expanded).toBe("true")
    // Spread out, nothing is shrunk or clipped.
    expect(three.style.scale).toBe("")
    expect(three.style.overflow).toBe("")
    await act(async () => viewport().dispatchEvent(new MouseEvent("pointerleave")))
    expect(viewport().dataset.expanded).toBeUndefined()
    // F8 and Tab move focus into the stack, which spreads it out for the keyboard too.
    await act(async () => (three.querySelector('[data-slot="toast-close"]') as HTMLButtonElement).focus())
    expect(viewport().dataset.expanded).toBe("true")
    await act(async () => (document.activeElement as HTMLElement).blur())
    expect(viewport().dataset.expanded).toBeUndefined()
  })

  test("a stack of two or more says how tall it is spread out, so a demo can keep that room", async () => {
    await act(async () => root.render(<Toaster />))
    await act(async () => {
      toast({ title: "One" })
    })
    expect(viewport().style.getPropertyValue("--toast-stack-expanded-height")).toBe("")
    await act(async () => {
      toast({ title: "Two" })
    })
    expect(viewport().style.getPropertyValue("--toast-stack-expanded-height")).toMatch(/px$/)
  })

  test("stack={false} keeps the column: no overlap and nothing hidden", async () => {
    await act(async () => root.render(<Toaster stack={false} />))
    await showFour()
    expect(viewport().dataset.stack).toBeUndefined()
    expect(viewport().className.split(" ")).not.toContain("*:col-start-1")
    expect(toasts().every((t) => t.dataset.stackIndex === undefined && t.style.visibility === "")).toBe(true)
  })

  test("the stack moves only when motion is allowed; under reduced motion it changes without sliding", () => {
    const classes = toastClassName.split(" ")
    expect(classes).toContain("motion-safe:transition-[translate,scale,opacity]")
    expect(classes.filter((c) => c.startsWith("transition-"))).toEqual(["transition-[opacity]"])
  })

  test("toasts given as children stack the same way", async () => {
    await act(async () =>
      root.render(
        <Toaster>
          <Toast open title="Older" />
          <Toast open title="Newer" />
        </Toaster>
      )
    )
    expect(toasts().map((t) => t.dataset.stackIndex)).toEqual(["1", "0"])
  })

  test("reusing an id replaces that toast instead of adding one", async () => {
    await act(async () => root.render(<Toaster />))
    await act(async () => {
      toast({ id: "saved", title: "Theme saved" })
      toast({ title: "Link copied" })
      toast({ id: "saved", title: "Theme saved again" })
    })
    expect(titles()).toEqual(["Link copied", "Theme saved again"])
  })

  test("only the first mounted Toaster shows toast() toasts; a second one shows only its children", async () => {
    await act(async () =>
      root.render(
        <>
          <Toaster />
          <Toaster>
            <Toast open title="From state" />
          </Toaster>
        </>
      )
    )
    await act(async () => {
      toast({ title: "Changes saved" })
    })
    expect(titles().sort()).toEqual(["Changes saved", "From state"])
  })
})

describe("Toast matches components/toast.spec.json", () => {
  test("info has its status icon in the info text color", () => {
    expect(variants).toContain("info")
    expect(toastIconVariants({ variant: "info" }).split(" ")).toContain("[&_svg]:text-text-info")
  })

  test.each(variants)("variant=%s applies every bound token", (variant) => {
    const close = new Set(toastCloseClassName.split(" "))
    const byPart: Record<string, Set<string>> = {
      root: new Set(toastClassName.split(" ")),
      viewport: new Set(toastViewportClassName.split(" ")),
      icon: new Set(toastIconVariants({ variant }).split(" ")),
      content: new Set(toastTextClassName.split(" ")),
      title: new Set(toastTitleClassName.split(" ")),
      description: new Set(toastDescriptionClassName.split(" ")),
      close,
      closeIcon: close,
      hitArea: close,
    }
    // The icon is sized with one size-* class on the button's svg, not a width and a height.
    const className = (b: ReturnType<typeof bindingsFor>[number]) =>
      b.part === "closeIcon" && (b.property === "width" || b.property === "height") ? `[&_svg]:${b.token}` : b.className
    const missing = bindingsFor(toastSpec, { variant })
      .filter((b) => !byPart[b.part]?.has(className(b)))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})

// Type check only (tsc): a toast always has a title, and an action always says where else to find it.
export function ToastNeedsATitleAndAltText() {
  return (
    <>
      {/* @ts-expect-error title is required */}
      <Toast />
      {/* @ts-expect-error altText is required */}
      <ToastAction>Undo</ToastAction>
    </>
  )
}

describe("Toast positions", () => {
  const viewports = () => [...document.querySelectorAll('[data-slot="toast-viewport"]')] as HTMLElement[]

  test("icon and text share the center line; a description keeps the icon level with the title", () => {
    expect(toastClassName.split(" ")).toEqual(expect.arrayContaining(["items-center", "has-data-[slot=toast-description]:items-start"]))
  })

  test.each(TOAST_POSITIONS)("position=%s sits in its corner or edge center and swipes toward it", async (position) => {
    await act(async () => root.render(<Toaster position={position}><Toast open title="Hi" /></Toaster>))
    const [list] = viewports()
    expect(list.dataset.position).toBe(position)
    const edge = position.startsWith("top") ? "top-0" : "bottom-0"
    expect(list.className.split(" ")).toContain(edge)
    expect(toastMotionClassNames[position]).toContain(position.endsWith("center") ? `animate-exit-slide-${position.startsWith("top") ? "top" : "bottom"}` : `animate-exit-slide-${position.endsWith("left") ? "left" : "right"}`)
  })

  test("at the top the older toasts peek out below the front one", async () => {
    await act(async () => root.render(<Toaster position="top-right" />))
    await act(async () => {
      toast({ title: "One" })
      toast({ title: "Two" })
    })
    const [one, two] = toasts()
    expect(two.dataset.stackY).toBe("0")
    expect(Number(one.dataset.stackY)).toBeGreaterThanOrEqual(0)
    expect(viewports()[0].className.split(" ")).toEqual(expect.arrayContaining(toastStackTopClassName.split(" ")))
  })

  test("a toast() call can pick another position, which adds a stack there only while it has toasts", async () => {
    await act(async () => root.render(<Toaster />))
    await act(async () => {
      toast({ title: "Here" })
      toast({ title: "There", position: "top-center" })
    })
    expect(viewports().map((v) => v.dataset.position).sort()).toEqual(["bottom-right", "top-center"])
    await act(async () => toast.dismiss())
    await act(async () => { await new Promise((r) => setTimeout(r, 1100)) })
    expect(viewports().map((v) => v.dataset.position)).toEqual(["bottom-right"])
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
  const showToast = () => act(async () => void toast({ title: "Saved", duration: 1000 }))

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  test("the next toast leaves after Dismiss was pressed with the pointer on the toast", async () => {
    vi.useFakeTimers()
    await act(async () => root.render(<Toaster />))
    await showToast()
    const close = document.querySelector<HTMLButtonElement>('[data-slot="toast-close"]')!
    focusFromAPress()
    fire(list(), "pointerenter")
    fire(close, "pointermove")
    await act(async () => {})
    close.focus()
    close.click()
    await act(async () => {})
    fire(list(), "pointerleave")
    await act(async () => {})
    await showToast()
    await act(async () => vi.advanceTimersByTime(1100))
    expect(open()).toBe(0)

  })

  test("focus left by a press does not hold a toast, keyboard focus does", async () => {
    vi.useFakeTimers()
    await act(async () => root.render(<Toaster />))
    await showToast()
    document.querySelector<HTMLElement>('[data-slot="toast"]')!.focus()
    await act(async () => {})
    await act(async () => vi.advanceTimersByTime(1100))
    expect(open()).toBe(1)
    ;(document.activeElement as HTMLElement).blur()
    focusFromAPress()
    await act(async () => {})
    document.querySelector<HTMLElement>('[data-slot="toast"]')!.focus()
    await act(async () => {})
    await act(async () => vi.advanceTimersByTime(1100))
    expect(open()).toBe(0)

  })

  test("a lost window focus holds a top page, not a framed one", async () => {
    vi.useFakeTimers()
    await act(async () => root.render(<Toaster />))
    await showToast()
    window.dispatchEvent(new Event("blur"))
    await act(async () => {})
    await act(async () => vi.advanceTimersByTime(1100))
    expect(open()).toBe(1)
    window.dispatchEvent(new Event("focus"))
    await act(async () => {})
    vi.spyOn(window, "parent", "get").mockReturnValue({} as Window)
    window.dispatchEvent(new Event("blur"))
    await act(async () => {})
    await act(async () => vi.advanceTimersByTime(1100))
    expect(open()).toBe(0)

  })
})
