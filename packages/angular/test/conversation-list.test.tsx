import { describe, test } from "vitest"

import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { ConversationList as RList, ConversationListItem as RItem } from "@/registry/werewolf/ui/conversation-list"
import { sameAsReact } from "./helpers/from-react"

describe("ConversationList", () => {
  test("rows: link, button, unread count, dot, typing", async () => {
    await sameAsReact(<RList label="Conversations" labels={{ typing: "Đang gõ" }}>
        <RItem href="/c/1" title="Linh Tran" preview="See you at 3" time="10:42" dateTime="2026-10-23T10:42" avatar={<RAvatar alt="" size="sm">LT</RAvatar>} unread={3} active />
        <RItem title="Design team" preview="Shipped" unread={120} />
        <RItem title="Agent" unread />
        <RItem title="Minh" typing />
        <RItem title="An" typing="An is typing" preview="hidden" unread={0} />
        {null}
      </RList>)
  })

  test("the title, preview and time take templates, and the unread words follow labels", async () => {
    await sameAsReact(<RList label="C" labels={{ unread: (n) => `${n ?? "Có"} chưa đọc` }}>
        <RItem title={<span className="font-bold">Linh</span>} preview={<span>Hi</span>} time={<span>Now</span>} unread={2} />
      </RList>)
  })
})
