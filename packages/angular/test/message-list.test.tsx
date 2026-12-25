import { describe, test } from "vitest"

import { MessageList as RList } from "@/registry/werewolf/ui/message-list"
import { MessageBubble as RBubble } from "@/registry/werewolf/ui/message-bubble"
import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { sameAsReact } from "./helpers/from-react"

describe("MessageList", () => {
  test("messages and a typing indicator with one avatar", async () => {
    await sameAsReact(<RList label="Messages with Linh" typingUsers={[{ name: "Linh", avatar: <RAvatar alt="" name="Linh Tran" /> }]} labels={{ jumpToLatest: "Mới nhất" }}>
        <RBubble value="a">Hi</RBubble>
        <RBubble value="b" side="end">Hello</RBubble>
      </RList>)
  })

  test("several typing users overlap in an AvatarStack, plain variant", async () => {
    const users = ["Linh", "An", "Minh", "Hoa"]
    await sameAsReact(<RList label="Group" typingVariant="plain" typingUsers={users.map((name) => ({ name, avatar: <RAvatar alt="" name={name} /> }))}>
        <RBubble>Hi</RBubble>
      </RList>)
  })

  test("typing without names, a typing avatar, selection mode", async () => {
    await sameAsReact(<RList label="Chat" typing typingAvatar={<RAvatar alt="">AI</RAvatar>} selectionMode defaultSelected={["a"]}>
        <RBubble value="a">One</RBubble>
        <RBubble value="b">Two</RBubble>
      </RList>)
  })
})
