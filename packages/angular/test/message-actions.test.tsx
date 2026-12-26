import { describe, expect, test, vi } from "vitest"

import { MessageActions as RActions } from "@/registry/werewolf/ui/message-actions"
import { sameAsReact } from "./helpers/from-react"

const noop = () => {}

describe("MessageActions", () => {
  test("every built-in action and a control of your own", async () => {
    await sameAsReact(<RActions onReact={noop} onReply={noop} onForward={noop} pinned onPinnedChange={noop} onSelect={noop} labels={{ reply: "Trả lời" }}>
        <button type="button">More</button>
      </RActions>, { ignore: /^(?:aria-controls|aria-expanded|aria-haspopup|data-state|tabindex|aria-describedby)$/ })
  })

  test("only reply", async () => {
    await sameAsReact(<RActions onReply={noop} />, { ignore: /^(?:tabindex|data-state|aria-describedby)$/ })
  })
})
