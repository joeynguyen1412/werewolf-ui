import { describe, expect, test } from "vitest"

import { MessageBubble as RBubble } from "@/registry/werewolf/ui/message-bubble"
import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { sameAsReact } from "./helpers/from-react"

const reactions = [
  { emoji: "👍", count: 2, reacted: true },
  { emoji: "🎉", count: 1 },
]
const noop = () => {}

describe("MessageBubble", () => {
  for (const variant of ["default", "accent", "plain"] as const)
    test(`${variant}, full message`, async () => {
      const props = {
        variant,
        side: "end",
        author: "Linh",
        time: "10:42",
        dateTime: "2026-10-23T10:42",
        status: "read",
        edited: true,
        pinned: true,
        forwarded: true,
        replyTo: { author: "Minh", text: "Lunch?", onClick: noop },
        reactions,
        onReactionToggle: noop,
        labels: { edited: "Đã sửa" },
      } as const
      await sameAsReact(<RBubble {...props} avatar={<RAvatar alt="" size="sm">LT</RAvatar>} toolbar={<button type="button">React</button>} actions={<button type="button">Copy</button>}>
          Hello there
        </RBubble>)
    })

  test("failed with retry, grouped, read-only reactions, quote without a click", async () => {
    const props = { status: "failed", onRetry: noop, grouped: true, author: "An", reactions, replyTo: { author: "B", text: "t" } } as const
    await sameAsReact(<RBubble {...props} avatar={<RAvatar alt="">A</RAvatar>}>
        Oops
      </RBubble>)
  })
})
