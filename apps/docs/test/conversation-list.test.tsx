// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/conversation-list.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { ConversationList, ConversationListItem, conversationListUnreadClassName } from "@/registry/werewolf/ui/conversation-list"

const listSpec = spec as ComponentSpec
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const slot = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)

const inbox = (
  <ConversationList label="Conversations">
    <ConversationListItem active href="#linh" title="Linh Tran" preview="Got it, thanks!" time="10:44" dateTime="2026-10-23T10:44" avatar={<Avatar alt="">LT</Avatar>} />
    <ConversationListItem href="#design" title="Design team" preview="The icons are in." time="09:12" unread={3} />
    <ConversationListItem href="#an" title="An Pham" preview="See you Monday." unread={0} />
    <ConversationListItem href="#minh" title="Minh" typing />
  </ConversationList>
)

describe("ConversationList", () => {
  test("is a named navigation list of links, the open one marked as the current page", () => {
    const out = dom(inbox)
    const nav = out.querySelector("nav")!
    expect(nav.getAttribute("aria-label")).toBe("Conversations")
    const links = [...nav.querySelectorAll("ul > li > a")]
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["#linh", "#design", "#an", "#minh"])
    expect(links[0].getAttribute("aria-current")).toBe("page")
    expect(links[0].hasAttribute("data-current")).toBe(true)
    expect(links[1].hasAttribute("aria-current")).toBe(false)
    expect(links[0].querySelector("time")?.getAttribute("datetime")).toBe("2026-10-23T10:44")
  })

  test("the unread count is size-inline-sm tall, bound in the spec, with no numeric step", () => {
    const classes = new Set(conversationListUnreadClassName.split(/\s+/))
    const rows = bindingsFor(listSpec, {}).filter((b) => b.part === "unread" && /^(height|min-width)$/.test(b.property))
    expect(rows.map((b) => b.className).sort()).toEqual(["h-inline-sm", "min-w-inline-sm"])
    for (const r of rows) expect(classes.has(r.className), r.className).toBe(true)
    expect([...classes].filter((c) => /^(h|min-w)-\d/.test(c))).toEqual([])
  })

  test("an unread count is a hidden pill with words for screen readers", () => {
    const out = dom(inbox)
    const [, design, an] = out.querySelectorAll("a")
    expect(design.hasAttribute("data-unread")).toBe(true)
    const pill = design.querySelector('[data-slot="conversation-list-unread"]')!
    expect(pill.getAttribute("aria-hidden")).toBe("true")
    expect(pill.textContent).toBe("3")
    expect(pill.className).toContain("bg-accent")
    expect(pill.className).toContain("text-text-on-accent")
    expect(design.querySelector(".sr-only")?.textContent).toBe(", 3 unread messages")
    expect(an.hasAttribute("data-unread")).toBe(false)
    expect(an.querySelector('[data-slot="conversation-list-unread"]')).toBeNull()
  })

  test("unread true is a dot, counts above 99 cap at 99+, and the words can be translated", () => {
    const out = dom(
      <ConversationList label="Chats" labels={{ unread: (count) => (count === undefined ? "Chưa đọc" : `${count} tin chưa đọc`) }}>
        <ConversationListItem title="Draft" unread />
        <ConversationListItem title="Busy" unread={150} />
        <ConversationListItem title="One" unread={1} />
      </ConversationList>
    )
    const [draft, busy, one] = out.querySelectorAll('[data-slot="conversation-list-item"]')
    expect(draft.querySelector('[data-slot="conversation-list-unread"]')?.textContent).toBe("")
    expect(draft.querySelector('[data-slot="conversation-list-unread"]')?.className).toContain("size-2")
    expect(draft.querySelector(".sr-only")?.textContent).toBe(", Chưa đọc")
    expect(busy.querySelector('[data-slot="conversation-list-unread"]')?.textContent).toBe("99+")
    expect(busy.querySelector(".sr-only")?.textContent).toBe(", 150 tin chưa đọc")
    expect(one.querySelector(".sr-only")?.textContent).toBe(", 1 tin chưa đọc")
    expect(dom(<ConversationList label="x"><ConversationListItem title="One" unread={1} /></ConversationList>).querySelector(".sr-only")?.textContent).toBe(", 1 unread message")
  })

  test("without href a row is a button; with asChild the row's classes and content move onto the child", () => {
    const out = dom(
      <ConversationList label="Chats">
        <ConversationListItem title="Report" />
        <ConversationListItem asChild active title="Router">
          <a href="/chats/router" />
        </ConversationListItem>
      </ConversationList>
    )
    const button = out.querySelector("button")!
    expect(button.getAttribute("type")).toBe("button")
    const link = out.querySelector("a")!
    expect(link.getAttribute("href")).toBe("/chats/router")
    expect(link.getAttribute("aria-current")).toBe("page")
    expect(link.getAttribute("data-slot")).toBe("conversation-list-item")
    expect(link.querySelector('[data-slot="conversation-list-title"]')?.textContent).toBe("Router")
  })

  test("typing replaces the last message with dots and words, read as part of the row", () => {
    const out = dom(
      <ConversationList label="Chats" labels={{ typing: "Đang soạn tin" }}>
        <ConversationListItem href="#a" title="Linh" preview="See you" typing />
        <ConversationListItem href="#b" title="Team" preview="Hi" typing="Minh is typing" unread={2} />
        <ConversationListItem href="#c" title="An" preview="Bye" />
      </ConversationList>
    )
    const [linh, team, an] = out.querySelectorAll("a")
    expect(linh.hasAttribute("data-typing")).toBe(true)
    expect(linh.querySelector('[data-slot="conversation-list-preview"]')).toBeNull()
    const line = linh.querySelector('[data-slot="conversation-list-typing"]')!
    expect(line.textContent).toBe("Đang soạn tin")
    expect(line.className).toContain("text-text-secondary")
    expect(line.querySelector('[aria-hidden="true"]')?.children).toHaveLength(3)
    expect(line.querySelector('[aria-hidden="true"] span')?.className).toContain("motion-safe:animate-pulse")
    expect(team.querySelector('[data-slot="conversation-list-typing"]')?.textContent).toBe("Minh is typing")
    expect(team.querySelector('[data-slot="conversation-list-unread"]')?.textContent).toBe("2")
    expect(an.hasAttribute("data-typing")).toBe(false)
    expect(an.querySelector('[data-slot="conversation-list-preview"]')?.textContent).toBe("Bye")
  })

  test("rows have pointer and keyboard feedback", () => {
    const row = slot(dom(inbox), "conversation-list-item")!
    for (const name of ["transition-control", "duration-fast", "ease-standard", "hover:overlay-hover", "active:overlay-pressed", "focus-visible:focus-ring"]) {
      expect(row.classList.contains(name), name).toBe(true)
    }
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const out = dom(inbox)
    const slots: Record<string, string> = {
      root: "conversation-list",
      list: "conversation-list-list",
      conversation: "conversation-list-item",
      title: "conversation-list-title",
      time: "conversation-list-time",
      preview: "conversation-list-preview",
      unread: "conversation-list-unread",
      typing: "conversation-list-typing",
    }
    for (const binding of bindingsFor(listSpec, {})) {
      const element = slot(out, slots[binding.part])
      expect(element?.classList.contains(binding.className), `${binding.scope} ${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="conversation-list"')
      expect(out).not.toContain("undefined")
    })
  }

  test("the Vietnamese preview declares the unread words it passes", () => {
    const defaults = defaultValues(controlsFor(listSpec))
    const vi = previewCode(previewTree(listSpec, defaults, "vi"), "vi")
    expect(vi).toContain("labels={conversationLabelsVi}")
    expect(vi).toContain("const conversationLabelsVi = { unread:")
    expect(vi).toContain("unread={3}")
  })
})
