import { afterEach, describe, expect, test, vi } from "vitest"
import { flushSync } from "svelte"

import * as RH from "@/registry/werewolf/ui/hover-card"
import { expectClientParity, mountSvelte, sv, ui } from "./helpers/parity"

// jsdom has no PointerEvent; a MouseEvent with pointerType stands in for it. It bubbles, as a real pointerdown does,
// since Svelte listens for it on the root.
const pointer = (type: string, pointerType: string) => Object.assign(new MouseEvent(type, { bubbles: !type.endsWith("enter") && !type.endsWith("leave") }), { pointerType })

// The Svelte primitive places the panel with attributes the React one leaves out.
const IGNORE = /^(?:tabindex|data-aria-hidden|aria-hidden|data-dismissable-layer|dir|data-side|data-align|style|aria-labelledby)$/
const parts = ui("hover-card", "HoverCard", "HoverCardTrigger", "HoverCardContent")
const card = (attrs: string, content = "Card") =>
  sv(parts, `<HoverCard ${attrs}><HoverCardTrigger>{#snippet child({ props })}<a href="/linh" {...props}>Linh</a>{/snippet}</HoverCardTrigger><HoverCardContent class="w-80">${content}</HoverCardContent></HoverCard>`, "let { openDelay, closeDelay, onOpenChange } = $props()")

describe("HoverCard", () => {
  afterEach(() => {
    vi.useRealTimers()
  })
  test("open", async () => {
    await expectClientParity(
      <RH.HoverCard open>
        <RH.HoverCardTrigger asChild><a href="/linh">Linh</a></RH.HoverCardTrigger>
        <RH.HoverCardContent className="w-80">Product designer</RH.HoverCardContent>
      </RH.HoverCard>,
      card("open", "Product designer"),
      { ignore: IGNORE },
    )
  })
  test("opens after the hover delay and closes after leaving", async () => {
    vi.useFakeTimers()
    const changes: boolean[] = []
    const { host, destroy } = await mountSvelte(card("{openDelay} {closeDelay} {onOpenChange}"), { openDelay: 100, closeDelay: 50, onOpenChange: (open: boolean) => changes.push(open) })
    const trigger = host.querySelector("a")!
    trigger.dispatchEvent(pointer("pointerenter", "mouse"))
    vi.advanceTimersByTime(99)
    expect(changes).toEqual([])
    vi.advanceTimersByTime(1)
    flushSync()
    expect(changes).toEqual([true])
    trigger.dispatchEvent(pointer("pointerleave", "mouse"))
    vi.advanceTimersByTime(50)
    flushSync()
    expect(changes).toEqual([true, false])
    destroy()
  })
  test("a touch does not open it", async () => {
    vi.useFakeTimers()
    const changes: boolean[] = []
    const { host, destroy } = await mountSvelte(card("{onOpenChange}"), { onOpenChange: (open: boolean) => changes.push(open) })
    const trigger = host.querySelector("a")!
    trigger.dispatchEvent(pointer("pointerenter", "touch"))
    trigger.dispatchEvent(pointer("pointerdown", "touch"))
    trigger.dispatchEvent(new FocusEvent("focus"))
    vi.advanceTimersByTime(1000)
    expect(changes).toEqual([])
    destroy()
  })
})
