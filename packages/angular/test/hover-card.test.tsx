import { afterEach, describe, expect, test, vi } from "vitest"

import * as RH from "@/registry/werewolf/ui/hover-card"
import { sameOnPage } from "./helpers/from-react"

// jsdom has no PointerEvent; a MouseEvent with pointerType stands in for it. It bubbles, as a real pointerdown does,
// since Svelte listens for it on the root.
const pointer = (type: string, pointerType: string) => Object.assign(new MouseEvent(type, { bubbles: !type.endsWith("enter") && !type.endsWith("leave") }), { pointerType })

// The Svelte primitive places the panel with attributes the React one leaves out.
const IGNORE = /^(?:tabindex|data-aria-hidden|aria-hidden|data-dismissable-layer|dir|data-side|data-align|style|aria-labelledby)$/

describe("HoverCard", () => {
  afterEach(() => {
    vi.useRealTimers()
  })
  test("open", async () => {
    await sameOnPage(<RH.HoverCard open>
        <RH.HoverCardTrigger asChild><a href="/linh">Linh</a></RH.HoverCardTrigger>
        <RH.HoverCardContent className="w-80">Product designer</RH.HoverCardContent>
      </RH.HoverCard>, { ignore: IGNORE })
  })
})
