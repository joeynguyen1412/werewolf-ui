// @vitest-environment jsdom
import { act, StrictMode, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/werewolf/ui/collapsible"
import { MessageBubble, messageBubbleRootClassName } from "@/registry/werewolf/ui/message-bubble"
import { MessageList, messageListTypingClassName } from "@/registry/werewolf/ui/message-list"
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/ui/radio-group"
import { Tabs, TabsContent, TabsList, TabsTrigger, tabsContentClassName } from "@/registry/werewolf/ui/tabs"
import { ToolCall, toolCallContentClassName } from "@/registry/werewolf/ui/tool-call"
import { Tree, TreeItem, treeGroupClassName } from "@/registry/werewolf/ui/tree"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root
beforeEach(() => {
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})
afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

const render = (node: React.ReactNode) => act(async () => root.render(node))
const slots = (name: string) => [...container.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)]
const initial = (name: string) => slots(name).map((element) => element.hasAttribute("data-initial"))
const click = (element: HTMLElement) => act(async () => element.click())

test("an entrance is written only for what was not there at the first render", () => {
  for (const className of [
    toolCallContentClassName,
    treeGroupClassName,
    tabsContentClassName,
    messageBubbleRootClassName,
    messageListTypingClassName,
  ]) {
    const starting = className.split(" ").filter((name) => name.includes("starting:"))
    expect(starting.length).toBeGreaterThan(0)
    for (const name of starting) expect(name).toContain("not-data-initial:starting:")
  }
})

describe("panels", () => {
  test("Collapsible: open by default shows at once, in the server markup too, and opens with motion after that", async () => {
    const panel = (
      <Collapsible defaultOpen>
        <CollapsibleTrigger>Details</CollapsibleTrigger>
        <CollapsibleContent>Text</CollapsibleContent>
      </Collapsible>
    )
    expect(renderToStaticMarkup(panel)).toContain('data-initial="true"')
    await render(panel)
    expect(initial("collapsible-content")).toEqual([true])
    await click(slots("collapsible-trigger")[0])
    await click(slots("collapsible-trigger")[0])
    expect(initial("collapsible-content")).toEqual([false])
  })

  test("ToolCall: open by default shows at once, opened later grows in", async () => {
    await render(
      <>
        <ToolCall title="Search" input="query" defaultOpen />
        <ToolCall title="Read" input="path" />
      </>,
    )
    expect(initial("tool-call-content")).toEqual([true])
    await click(slots("tool-call-header")[1])
    expect(initial("tool-call-content")).toEqual([true, false])
  })

  test("Tree: an expanded branch starts settled, so focus rings are not clipped", async () => {
    await render(
      <Tree aria-label="Files" defaultExpanded={["src"]}>
        <TreeItem value="src" label="src">
          <TreeItem value="app" label="app.tsx" />
        </TreeItem>
        <TreeItem value="docs" label="docs">
          <TreeItem value="readme" label="readme.md" />
        </TreeItem>
      </Tree>,
    )
    expect(initial("tree-group")).toEqual([true])
    expect(slots("tree-group")[0].hasAttribute("data-settled")).toBe(true)
    await click(slots("tree-toggle").at(-1)!)
    expect(initial("tree-group")).toEqual([true, false])
    expect(slots("tree-group")[1].hasAttribute("data-settled")).toBe(false)
  })
})

describe("marks", () => {
  test("Checkbox: a preset check shows at once, a new one scales in", async () => {
    await render(
      <>
        <Checkbox aria-label="Preset" defaultChecked />
        <Checkbox aria-label="Empty" />
      </>,
    )
    expect(initial("checkbox-indicator")).toEqual([true])
    await click(slots("checkbox")[1])
    expect(initial("checkbox-indicator")).toEqual([true, false])
    await click(slots("checkbox")[0])
    await click(slots("checkbox")[0])
    expect(initial("checkbox-indicator")).toEqual([false, false])
  })

  test("Checkbox: a controlled check follows its own value", async () => {
    const box = (checked: boolean) => <Checkbox aria-label="Controlled" checked={checked} />
    await render(box(true))
    expect(initial("checkbox-indicator")).toEqual([true])
    await render(box(false))
    await render(box(true))
    expect(initial("checkbox-indicator")).toEqual([false])
  })

  test("RadioGroup: the preset dot shows at once, a new pick scales in", async () => {
    await render(
      <RadioGroup aria-label="Size" defaultValue="a">
        <RadioGroupItem value="a" aria-label="A" />
        <RadioGroupItem value="b" aria-label="B" />
      </RadioGroup>,
    )
    expect(initial("radio-group-indicator")).toEqual([true])
    await click(slots("radio-group-item")[1])
    expect(slots("radio-group-indicator").at(-1)!.hasAttribute("data-initial")).toBe(false)
    await click(slots("radio-group-item")[0])
    expect(slots("radio-group-item")[0].querySelector("[data-initial]")).toBeNull()
  })

  test("Tabs: the first panel shows at once, a picked one fades in", async () => {
    function Controlled() {
      const [value, setValue] = useState("a")
      return (
        <Tabs value={value} onValueChange={setValue} activationMode="manual">
          <TabsList aria-label="Views">
            <TabsTrigger value="a">A</TabsTrigger>
            <TabsTrigger value="b">B</TabsTrigger>
          </TabsList>
          <TabsContent value="a">One</TabsContent>
          <TabsContent value="b">Two</TabsContent>
        </Tabs>
      )
    }
    await render(<Controlled />)
    expect(initial("tabs-content")).toEqual([true, false])
    const pick = (index: number) =>
      act(async () => slots("tabs-trigger")[index].dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 })))
    await pick(1)
    expect(slots("tabs-content")[1].dataset.state).toBe("active")
    expect(initial("tabs-content")).toEqual([false, false])
    await pick(0)
    expect(initial("tabs-content")).toEqual([false, false])
  })
})

describe("MessageList", () => {
  const list = (ids: string[], typing = false) => (
    <MessageList label="Chat" typing={typing}>
      {ids.map((id) => (
        <MessageBubble key={id} value={id}>
          {id}
        </MessageBubble>
      ))}
    </MessageList>
  )
  const arriving = () =>
    slots("message-bubble")
      .filter((bubble) => !bubble.hasAttribute("data-initial"))
      .map((bubble) => bubble.dataset.value)

  test("opens with every message in place, in the server markup too", async () => {
    expect(renderToStaticMarkup(list(["a", "b"])).match(/data-initial="true"/g)).toHaveLength(2)
    await render(list(["a", "b"], true))
    expect(arriving()).toEqual([])
    expect(initial("message-list-typing")).toEqual([true])
  })

  test("a new message arrives; the ones before it stay as they were", async () => {
    await render(list(["a", "b"]))
    await render(list(["a", "b", "c"], true))
    expect(arriving()).toEqual(["c"])
    expect(initial("message-list-typing")).toEqual([false])
  })

  test("older history loaded above shows at once, also together with a new message", async () => {
    await render(list(["c", "d"]))
    await render(list(["a", "b", "c", "d", "e"]))
    expect(arriving()).toEqual(["e"])
  })

  test("another conversation in the same list shows at once", async () => {
    await render(list(["a", "b"]))
    await render(list(["x", "y", "z"]))
    expect(arriving()).toEqual([])
  })

  test("in an empty list the first message sent arrives, and a loaded history does not", async () => {
    await render(list([]))
    await render(list(["a"]))
    expect(arriving()).toEqual(["a"])
    await render(list([]))
    await render(list(["x", "y"]))
    expect(arriving()).toEqual([])
  })

  test("marks are in place before the list reads its scroll height", async () => {
    await render(list(["c", "d"]))
    const seen: (string | undefined)[][] = []
    Object.defineProperty(slots("message-list-viewport")[0], "scrollHeight", {
      configurable: true,
      get: () => {
        seen.push(arriving())
        return 0
      },
    })
    await render(list(["a", "b", "c", "d"]))
    expect(seen.length).toBeGreaterThan(0)
    expect(seen.every((names) => names.length === 0)).toBe(true)
  })

  test("messages that render without the list still arrive", async () => {
    let add = () => {}
    function Messages() {
      const [ids, setIds] = useState(["a", "b"])
      add = () => setIds((all) => [...all, "c"])
      return ids.map((id) => (
        <MessageBubble key={id} value={id}>
          {id}
        </MessageBubble>
      ))
    }
    await render(
      <MessageList label="Chat">
        <Messages />
      </MessageList>,
    )
    await act(async () => add())
    expect(arriving()).toEqual(["c"])
  })

  test("Strict Mode mounts twice and still opens in place", async () => {
    await render(<StrictMode>{list(["a", "b"])}</StrictMode>)
    expect(arriving()).toEqual([])
    await render(<StrictMode>{list(["a", "b", "c"])}</StrictMode>)
    expect(arriving()).toEqual(["c"])
  })

  test("a message outside a list keeps its entrance", async () => {
    await render(<MessageBubble value="a">Hi</MessageBubble>)
    expect(arriving()).toEqual(["a"])
  })
})
