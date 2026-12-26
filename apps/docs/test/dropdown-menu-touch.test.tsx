// @vitest-environment jsdom
// A finger outside a modal menu: its click comes after it lifts and must still find the page blocked, so the menu closes
// at the click and not at the press. The Chromium check is .claude/skills/verify/playground/examples/menu-dialog.mjs.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/registry/werewolf/ui/dropdown-menu"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root
beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {}
})
beforeEach(async () => {
  vi.useFakeTimers()
  container = document.body.appendChild(document.createElement("div"))
  root = createRoot(container)
})
afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  vi.useRealTimers()
})

const changes: boolean[] = []
const open = async (modal = true) => {
  changes.length = 0
  await act(async () =>
    root.render(
      <DropdownMenu defaultOpen modal={modal} onOpenChange={(value) => changes.push(value)}>
        <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>One</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    ),
  )
}
const send = (type: string, pointerType = "touch") =>
  act(async () => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true })
    Object.defineProperty(event, "pointerType", { value: pointerType })
    document.body.dispatchEvent(event)
  })

describe("a finger outside a modal menu", () => {
  test("a tap closes it at the click, with the page blocked until then", async () => {
    await open()
    await send("pointerdown")
    await send("pointerup")
    expect([changes, document.body.style.pointerEvents]).toEqual([[], "none"])
    await send("click")
    expect([changes, document.body.style.pointerEvents]).toEqual([[false], ""])
    await act(async () => vi.advanceTimersByTime(1000))
    expect(changes).toEqual([false])
  })

  test("a swipe the browser takes closes it", async () => {
    await open()
    await send("pointerdown")
    await send("pointercancel")
    expect(changes).toEqual([false])
  })

  test("a swipe or a long press with no click closes it a moment after the finger lifts", async () => {
    await open()
    await send("pointerdown")
    await act(async () => vi.advanceTimersByTime(2000))
    expect(changes).toEqual([])
    await send("pointerup")
    await act(async () => vi.advanceTimersByTime(400))
    expect(changes).toEqual([false])
  })

  test("a mouse press closes it at once, as before", async () => {
    await open()
    await send("pointerdown", "mouse")
    expect(changes).toEqual([false])
  })

  test("a non-modal menu closes at the press, as before", async () => {
    await open(false)
    await send("pointerdown")
    expect(changes).toEqual([false])
  })
})
