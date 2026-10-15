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
  toastTitleClassName,
  toastViewportClassName,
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
      title: new Set(toastTitleClassName.split(" ")),
      description: new Set(toastDescriptionClassName.split(" ")),
      close,
      hitArea: close,
    }
    const missing = bindingsFor(toastSpec, { variant })
      .filter((b) => !byPart[b.part]?.has(b.className))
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
