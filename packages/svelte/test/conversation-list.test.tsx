import { describe, expect, test } from "vitest"

import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { ConversationList as RList, ConversationListItem as RItem } from "@/registry/werewolf/ui/conversation-list"
import { expectParity, sv, svelteHtml, ui } from "./helpers/parity"

const imports = [ui("conversation-list", "ConversationList", "ConversationListItem"), ui("avatar", "Avatar")]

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
      sv(
        imports,
        `<ConversationList label="Conversations" labels={{ typing: "Đang gõ" }}>
  <ConversationListItem href="/c/1" title="Linh Tran" preview="See you at 3" time="10:42" dateTime="2026-10-23T10:42" unread={3} active>
    {#snippet avatar()}<Avatar alt="" size="sm">LT</Avatar>{/snippet}
  </ConversationListItem>
  <ConversationListItem title="Design team" preview="Shipped" unread={120} />
  <ConversationListItem title="Agent" unread />
  <ConversationListItem title="Minh" typing />
  <ConversationListItem title="An" typing="An is typing" preview="hidden" unread={0} />
</ConversationList>`,
      ),
    )
  })

  test("the title, preview and time take snippets, and the unread words follow labels", async () => {
    await expectParity(
      <RList label="C" labels={{ unread: (n) => `${n ?? "Có"} chưa đọc` }}>
        <RItem title={<b>Linh</b>} preview={<i>Hi</i>} time={<span>Now</span>} unread={2} />
      </RList>,
      sv(
        imports,
        `<ConversationList label="C" labels={{ unread: (n) => \`\${n ?? "Có"} chưa đọc\` }}>
  <ConversationListItem unread={2}>
    {#snippet title()}<b>Linh</b>{/snippet}
    {#snippet preview()}<i>Hi</i>{/snippet}
    {#snippet time()}<span>Now</span>{/snippet}
  </ConversationListItem>
</ConversationList>`,
      ),
    )
  })

  test("a row outside a list is a plain button", async () => {
    const html = await svelteHtml(sv(imports, `<ConversationListItem title="X" />`))
    expect(html).toContain('<button data-slot="conversation-list-item"')
    expect(html).not.toContain("<li")
  })
})
