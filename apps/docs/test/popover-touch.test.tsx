// @vitest-environment jsdom
// Modal Popover: its own trigger stays clickable while open, so tapping or clicking the trigger closes it without
// firing outside-dismissal handlers (even when onInteractOutside prevents default).
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { Button } from "@/registry/werewolf/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/ui/popover"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})

beforeEach(() => {
  vi.useFakeTimers()
  container = document.body.appendChild(document.createElement("div"))
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  vi.useRealTimers()
})

const trigger = () => container.querySelector<HTMLButtonElement>('[data-slot="popover-trigger"]')!
const panel = () => document.querySelector('[data-slot="popover-content"]')

const dispatchTap = async (target: EventTarget, pointerType = "touch") => {
  for (const type of ["pointerdown", "pointerup", "click"]) {
    await act(async () => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0 })
      Object.defineProperty(event, "pointerType", { value: pointerType })
      target.dispatchEvent(event)
    })
  }
}

describe("modal Popover trigger tap", () => {
  test("trigger stays pointer-events auto while modal Popover is open and tapping it closes without firing onInteractOutside", async () => {
    const onInteractOutside = vi.fn((event: Event) => event.preventDefault())
    const changes: boolean[] = []
    await act(async () =>
      root.render(
        <Popover modal defaultOpen onOpenChange={(open) => changes.push(open)}>
          <PopoverTrigger asChild>
            <Button variant="secondary">Share</Button>
          </PopoverTrigger>
          <PopoverContent aria-label="Share" onInteractOutside={onInteractOutside}>
            Body
          </PopoverContent>
        </Popover>,
      ),
    )
    await act(async () => vi.advanceTimersByTime(10))

    expect(document.body.style.pointerEvents).toBe("none")
    expect(trigger().style.pointerEvents).toBe("auto")

    await dispatchTap(trigger())
    await act(async () => vi.advanceTimersByTime(10))

    expect(onInteractOutside).not.toHaveBeenCalled()
    expect(panel()).toBeNull()
    expect(changes).toEqual([false])
    expect(document.body.style.pointerEvents).toBe("")
    expect(trigger().style.pointerEvents).toBe("")
  })

  test("non-modal Popover closes on trigger tap even when onInteractOutside prevents default", async () => {
    const onInteractOutside = vi.fn((event: Event) => event.preventDefault())
    await act(async () =>
      root.render(
        <Popover defaultOpen>
          <PopoverTrigger asChild>
            <Button variant="secondary">Share</Button>
          </PopoverTrigger>
          <PopoverContent aria-label="Share" onInteractOutside={onInteractOutside}>
            Body
          </PopoverContent>
        </Popover>,
      ),
    )
    await act(async () => vi.advanceTimersByTime(10))

    await dispatchTap(trigger())
    expect(panel()).toBeNull()
  })

  test("modal Popover: a tap outside closes at click, keeping body blocked until then", async () => {
    const changes: boolean[] = []
    await act(async () =>
      root.render(
        <Popover modal defaultOpen onOpenChange={(open) => changes.push(open)}>
          <PopoverTrigger asChild>
            <Button variant="secondary">Share</Button>
          </PopoverTrigger>
          <PopoverContent aria-label="Share">Body</PopoverContent>
        </Popover>,
      ),
    )
    await act(async () => vi.advanceTimersByTime(10))

    await act(async () => {
      const down = new MouseEvent("pointerdown", { bubbles: true, cancelable: true, button: 0 })
      Object.defineProperty(down, "pointerType", { value: "touch" })
      document.documentElement.dispatchEvent(down)
    })
    expect([changes, document.body.style.pointerEvents]).toEqual([[], "none"])

    await act(async () => {
      document.documentElement.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, cancelable: true }))
      document.documentElement.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))
    })
    await act(async () => vi.advanceTimersByTime(10))
    expect([changes, document.body.style.pointerEvents]).toEqual([[false], ""])
  })
})
