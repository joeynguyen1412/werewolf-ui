import { describe, expect, test } from "vitest"
import { h } from "vue"
import { renderToString } from "vue/server-renderer"
import { createSSRApp } from "vue"

import { ConversationList as RList, ConversationListItem as RItem } from "@/registry/werewolf/ui/conversation-list"
import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { ConversationList as VList, ConversationListItem as VItem } from "@/registry/werewolf/vue/ui/conversation-list"
import { Avatar as VAvatar } from "@/registry/werewolf/vue/ui/avatar"
import { expectParity } from "./helpers/parity"

describe("ConversationList", () => {
  test("rows: link, button, unread count, dot, typing", async () => {
    await expectParity(
      <RList label="Conversations" labels={{ typing: "Đang gõ" }}>
        <RItem href="/c/1" title="Linh Tran" preview="See you at 3" time="10:42" dateTime="2026-10-23T10:42" avatar={<RAvatar alt="" size="sm">LT</RAvatar>} unread={3} active />
        <RItem title="Design team" preview="Shipped" unread={120} />
        <RItem title="Agent" unread />
        <RItem title="Minh" typing />
        <RItem title="An" typing="An is typing" preview="hidden" unread={0} />
        {null}
      </RList>,
      VList,
      { label: "Conversations", labels: { typing: "Đang gõ" } },
      {
        default: () => [
          h(VItem, { href: "/c/1", title: "Linh Tran", preview: "See you at 3", time: "10:42", dateTime: "2026-10-23T10:42", unread: 3, active: true }, { avatar: () => h(VAvatar, { alt: "", size: "sm" }, () => "LT") }),
          h(VItem, { title: "Design team", preview: "Shipped", unread: 120 }),
          h(VItem, { title: "Agent", unread: true }),
          h(VItem, { title: "Minh", typing: true }),
          h(VItem, { title: "An", typing: "An is typing", preview: "hidden", unread: 0 }),
        ],
      },
    )
  })

  test("a global Button component does not replace the row button", async () => {
    const app = createSSRApp({ render: () => h(VList, { label: "C" }, () => [h(VItem, { title: "X" })]) })
    app.component("Button", { render: () => h("div", "wrong") })
    const html = await renderToString(app)
    expect(html).toContain('<button data-slot="conversation-list-item"')
  })
})
