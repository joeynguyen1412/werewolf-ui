// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { Button } from "@/registry/werewolf/ui/button"
import { MessageActions } from "@/registry/werewolf/ui/message-actions"
import { MessageBubble, MessageSelectionContext, type MessageSelection } from "@/registry/werewolf/ui/message-bubble"
import { MessageList } from "@/registry/werewolf/ui/message-list"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import { Token } from "@/registry/werewolf/ui/token"
import { Tokenizer } from "@/registry/werewolf/ui/tokenizer"
import { Toolbar, ToolbarGroup, ToolbarSeparator } from "@/registry/werewolf/ui/toolbar"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("Local derived scenarios (React)", () => {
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
    document.body.innerHTML = ""
  })

  const mount = (node: React.ReactNode) => act(() => root.render(node))
  const press = async (target: Element, key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
    await act(async () => {
      target.dispatchEvent(event)
    })
    return event
  }
  const pointer = (type: string, pointerType = "mouse") => {
    const event = new MouseEvent(type, { bubbles: true })
    Object.defineProperty(event, "pointerType", { value: pointerType })
    return event
  }

  test("[local.toolbar.roving-tabindex] keeps one Tab stop, skips disabled items, wraps or clamps on loop, and moves vertically", async () => {
    await mount(
      <Toolbar aria-label="Formatting">
        <Button size="sm" variant="ghost">Bold</Button>
        <Button size="sm" variant="ghost" disabled>Italic</Button>
        <Button size="sm" variant="ghost">Underline</Button>
        <Button size="sm" variant="ghost">Share</Button>
      </Toolbar>,
    )
    const enabled = () => [...container.querySelectorAll<HTMLButtonElement>("button:not([disabled])")]
    expect(enabled().map((b) => b.textContent)).toEqual(["Bold", "Underline", "Share"])
    expect(enabled().map((b) => b.tabIndex)).toEqual([0, -1, -1])

    act(() => enabled()[0].focus())
    await press(enabled()[0], "ArrowRight")
    expect(document.activeElement).toBe(enabled()[1])
    expect(enabled().map((b) => b.tabIndex)).toEqual([-1, 0, -1])

    await press(enabled()[1], "End")
    expect(document.activeElement).toBe(enabled()[2])
    await press(enabled()[2], "ArrowRight")
    expect(document.activeElement).toBe(enabled()[0])
    await press(enabled()[0], "ArrowLeft")
    expect(document.activeElement).toBe(enabled()[2])
    await press(enabled()[2], "Home")
    expect(document.activeElement).toBe(enabled()[0])

    await mount(
      <Toolbar aria-label="Formatting" orientation="vertical" loop={false}>
        <Button size="sm" variant="ghost">Cut</Button>
        <ToolbarSeparator />
        <Button size="sm" variant="ghost">Copy</Button>
      </Toolbar>,
    )
    expect(container.querySelector('[role="separator"]')?.getAttribute("aria-orientation")).toBe("horizontal")
    act(() => enabled()[0].focus())
    await press(enabled()[0], "ArrowUp")
    expect(document.activeElement).toBe(enabled()[0])
    await press(enabled()[0], "ArrowDown")
    expect(document.activeElement).toBe(enabled()[1])
    await press(enabled()[1], "ArrowDown")
    expect(document.activeElement).toBe(enabled()[1])
  })

  test("[local.toolbar.nested-toggle-group] keeps one Tab stop across nested ToggleGroups via CompositeFocusContext", async () => {
    await mount(
      <Toolbar aria-label="Formatting">
        <ToggleGroup type="multiple" aria-label="Marks" size="sm">
          <ToggleGroupItem value="bold" aria-label="Bold">B</ToggleGroupItem>
          <ToggleGroupItem value="italic" aria-label="Italic">I</ToggleGroupItem>
        </ToggleGroup>
        <ToolbarSeparator />
        <ToggleGroup type="single" aria-label="Align" size="sm" defaultValue="left">
          <ToggleGroupItem value="left" aria-label="Left">L</ToggleGroupItem>
          <ToggleGroupItem value="right" aria-label="Right">R</ToggleGroupItem>
        </ToggleGroup>
        <ToolbarGroup aria-label="Actions">
          <Button size="sm" variant="ghost">Share</Button>
        </ToolbarGroup>
      </Toolbar>,
    )
    const buttons = () => [...container.querySelectorAll<HTMLButtonElement>("button:not([disabled])")]
    expect(buttons().map((b) => b.textContent)).toEqual(["B", "I", "L", "R", "Share"])
    expect(buttons().filter((b) => b.tabIndex === 0)).toHaveLength(1)
    expect(buttons().map((b) => b.tabIndex)).toEqual([0, -1, -1, -1, -1])

    act(() => buttons()[0].focus())
    await press(buttons()[0], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[1])
    await press(buttons()[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[2])
    await press(buttons()[2], "ArrowRight")
    await press(buttons()[3], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[4])
    expect(buttons().map((b) => b.tabIndex)).toEqual([-1, -1, -1, -1, 0])

    await press(buttons()[4], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[3])
    await act(async () => buttons()[3].click())
    expect(buttons()[3].getAttribute("aria-checked")).toBe("true")
    expect(buttons().filter((b) => b.tabIndex === 0)).toHaveLength(1)
  })

  test("[local.toolbar.rtl] reverses ArrowLeft and ArrowRight with explicit and inherited RTL", async () => {
    await mount(
      <Toolbar aria-label="Formatting" dir="rtl">
        <Button size="sm" variant="ghost">First</Button>
        <Button size="sm" variant="ghost">Second</Button>
        <Button size="sm" variant="ghost">Third</Button>
      </Toolbar>,
    )
    const buttons = () => [...container.querySelectorAll<HTMLButtonElement>("button")]
    act(() => buttons()[0].focus())
    await press(buttons()[0], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[1])
    await press(buttons()[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
    await press(buttons()[0], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[2])

    await mount(
      <div dir="rtl">
        <Toolbar aria-label="Inherited RTL">
          <Button size="sm" variant="ghost">First</Button>
          <Button size="sm" variant="ghost">Second</Button>
          <Button size="sm" variant="ghost">Third</Button>
        </Toolbar>
      </div>,
    )
    act(() => buttons()[0].focus())
    await press(buttons()[0], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[1])
    await press(buttons()[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
    await press(buttons()[0], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[2])
  })

  test("[local.toolbar.text-input-arrow-passthrough] lets text inputs keep ArrowLeft, ArrowRight, Home, and End", async () => {
    await mount(
      <Toolbar aria-label="Search toolbar">
        <Button size="sm" variant="ghost">Back</Button>
        <input type="text" aria-label="Filter" defaultValue="alpha" />
        <Button size="sm" variant="ghost">Next</Button>
      </Toolbar>,
    )
    const back = container.querySelectorAll<HTMLButtonElement>("button")[0]
    const input = container.querySelector<HTMLInputElement>("input")!
    const next = container.querySelectorAll<HTMLButtonElement>("button")[1]

    act(() => back.focus())
    await press(back, "ArrowRight")
    expect(document.activeElement).toBe(input)
    expect(input.tabIndex).toBe(0)
    expect(back.tabIndex).toBe(-1)

    for (const keyName of ["ArrowLeft", "ArrowRight", "Home", "End"]) {
      const ev = await press(input, keyName)
      expect(ev.defaultPrevented, keyName).toBe(false)
      expect(document.activeElement, keyName).toBe(input)
    }

    act(() => next.focus())
    expect(next.tabIndex).toBe(0)
    expect(input.tabIndex).toBe(-1)
  })

  test("[local.message-actions.hover-and-focus-reveal] reveals toolbar on hover, focus-within, touch tap, and open popover", async () => {
    await mount(
      <MessageBubble
        toolbar={<MessageActions onReact={() => {}} onReply={() => {}} onPinnedChange={() => {}} />}
      >
        Hello team
      </MessageBubble>,
    )
    const bubble = container.querySelector<HTMLElement>('[data-slot="message-bubble"]')!
    const content = container.querySelector<HTMLElement>('[data-slot="message-bubble-content"]')!
    const toolbarSlot = container.querySelector<HTMLElement>('[data-slot="message-bubble-toolbar"]')!

    for (const cls of [
      "opacity-0",
      "pointer-events-none",
      "group-hover/message:opacity-100",
      "group-hover/message:pointer-events-auto",
      "group-focus-within/message:opacity-100",
      "group-focus-within/message:pointer-events-auto",
      "group-data-active/message:opacity-100",
      "group-data-active/message:pointer-events-auto",
      "has-data-[state=open]:opacity-100",
      "has-data-[state=open]:pointer-events-auto",
    ]) {
      expect(toolbarSlot.className, cls).toContain(cls)
    }

    const reactBtn = toolbarSlot.querySelector<HTMLButtonElement>('button[aria-label="React"]')!
    act(() => reactBtn.focus())
    expect(document.activeElement).toBe(reactBtn)

    await act(async () => content.dispatchEvent(pointer("pointerup", "touch")))
    expect(bubble.hasAttribute("data-active")).toBe(true)
    await act(async () => document.body.dispatchEvent(pointer("pointerdown")))
    expect(bubble.hasAttribute("data-active")).toBe(false)

    await act(async () => reactBtn.click())
    expect(toolbarSlot.querySelector('[data-state="open"]')).not.toBeNull()
    expect(document.querySelector('[data-slot="message-actions-popover"]')).not.toBeNull()
  })

  test("[local.message-actions.pin-toggle-feedback] toggles aria-pressed and cross-fades outline/filled pin icons", async () => {
    const calls: boolean[] = []
    await mount(<MessageActions pinned={false} onPinnedChange={(next) => calls.push(next)} />)
    const pin = () => container.querySelector<HTMLButtonElement>('button[aria-label="Pin"]')!
    const svgs = () => [...pin().querySelectorAll("svg")]

    expect(pin().getAttribute("aria-pressed")).toBe("false")
    expect(svgs().map((s) => s.classList.contains("opacity-0"))).toEqual([false, true])

    await act(async () => pin().click())
    expect(calls).toEqual([true])

    await mount(<MessageActions pinned onPinnedChange={(next) => calls.push(next)} />)
    expect(pin().getAttribute("aria-pressed")).toBe("true")
    expect(svgs().map((s) => s.classList.contains("opacity-0"))).toEqual([true, false])

    await act(async () => pin().click())
    expect(calls).toEqual([true, false])
  })

  test("[local.message-actions.keyboard-reach] supports roving tabindex, wrapping, Home/End, custom children, and RTL", async () => {
    await mount(
      <div style={{ direction: "ltr" }}>
        <MessageActions onReact={() => {}} onReply={() => {}} onForward={() => {}} onPinnedChange={() => {}} onSelect={() => {}}>
          <button type="button">More</button>
        </MessageActions>
      </div>,
    )
    const buttons = () => [...container.querySelectorAll<HTMLButtonElement>('[role="toolbar"] button:not([disabled])')]
    expect(buttons().map((b) => b.tabIndex)).toEqual([0, -1, -1, -1, -1, -1])

    act(() => buttons()[0].focus())
    await press(buttons()[0], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[1])
    await press(buttons()[1], "End")
    expect(document.activeElement).toBe(buttons()[5])
    await press(buttons()[5], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
    await press(buttons()[0], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[5])
    await press(buttons()[5], "Home")
    expect(document.activeElement).toBe(buttons()[0])

    await mount(
      <div dir="rtl">
        <MessageActions onReply={() => {}} onForward={() => {}} onSelect={() => {}} />
      </div>,
    )
    act(() => buttons()[0].focus())
    await press(buttons()[0], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[1])
    await press(buttons()[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
  })

  test("[local.message-bubble.multi-select-toggle] toggles row/checkbox, Shift range, Escape exit, and ignores interactive children", async () => {
    const onRetry = vi.fn()
    const onReplyClick = vi.fn()
    function Host() {
      const [mode, setMode] = React.useState(true)
      const [selected, setSelected] = React.useState<string[]>([])
      return (
        <MessageList label="Chat" selectionMode={mode} onSelectionModeChange={setMode} selected={selected} onSelectedChange={setSelected}>
          <MessageBubble
            value="m1"
            status="failed"
            onRetry={onRetry}
            replyTo={{ author: "Linh", text: "Quote", onClick: onReplyClick }}
            toolbar={<button type="button">Toolbar</button>}
          >
            First
          </MessageBubble>
          <MessageBubble value="m2">Second</MessageBubble>
          <MessageBubble value="m3">Third</MessageBubble>
          <MessageBubble>Unselectable</MessageBubble>
        </MessageList>
      )
    }
    await mount(<Host />)

    const rows = () => [...container.querySelectorAll<HTMLElement>('[data-slot="message-bubble"]')]
    const boxes = () => [...container.querySelectorAll<HTMLButtonElement>('[data-slot="message-bubble-select"] [role="checkbox"]')]
    expect(boxes()).toHaveLength(3)
    expect(rows()[3].hasAttribute("data-selectable")).toBe(false)
    expect(container.querySelector('[data-slot="message-bubble-toolbar"]')).toBeNull()

    await act(async () => container.querySelector<HTMLElement>('[data-slot="message-bubble-retry"]')!.click())
    await act(async () => container.querySelector<HTMLElement>('[data-slot="message-bubble-reply"]')!.click())
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(onReplyClick).toHaveBeenCalledTimes(1)
    expect(rows()[0].hasAttribute("data-selected")).toBe(false)

    await act(async () => rows()[0].querySelector<HTMLElement>('[data-slot="message-bubble-content"]')!.click())
    expect(rows()[0].hasAttribute("data-selected")).toBe(true)
    expect(boxes()[0].getAttribute("aria-checked")).toBe("true")

    await act(async () => boxes()[2].dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, shiftKey: true })))
    expect(rows().slice(0, 3).map((r) => r.hasAttribute("data-selected"))).toEqual([true, true, true])
    expect(container.querySelector('[data-slot="message-list-selection-status"]')?.textContent).toBe("3 selected")

    await act(async () => boxes()[1].click())
    expect(rows()[1].hasAttribute("data-selected")).toBe(false)
    expect(boxes()[1].getAttribute("aria-checked")).toBe("false")

    await press(container.querySelector('[data-slot="message-list-viewport"]')!, "Escape")
    expect(boxes()).toHaveLength(0)

    // Controlled selection hold: checkbox remains synced to selection.isSelected.
    const held: MessageSelection = { selectionMode: true, isSelected: () => false, toggle: vi.fn() }
    await mount(
      <MessageSelectionContext.Provider value={held}>
        <MessageBubble value="held">Held</MessageBubble>
      </MessageSelectionContext.Provider>,
    )
    const heldBox = container.querySelector<HTMLButtonElement>('[role="checkbox"]')!
    await act(async () => heldBox.click())
    expect(held.toggle).toHaveBeenCalledWith("held", false)
    expect(heldBox.getAttribute("aria-checked")).toBe("false")
  })

  test("[local.token.remove-keyboard-and-pointer] exposes focusable native remove button and triggers onRemove on pointer and keyboard", async () => {
    const onRemove = vi.fn()
    await mount(
      <Token onRemove={onRemove} removeLabel="Remove spacing-md">
        spacing-md
      </Token>,
    )
    const btn = container.querySelector<HTMLButtonElement>('[data-slot="token-remove"]')!
    expect(btn.tagName).toBe("BUTTON")
    expect(btn.getAttribute("type")).toBe("button")
    expect(btn.getAttribute("aria-label")).toBe("Remove spacing-md")

    act(() => btn.focus())
    expect(document.activeElement).toBe(btn)
    const enter = await press(btn, "Enter")
    const space = await press(btn, " ")
    expect(enter.defaultPrevented).toBe(false)
    expect(space.defaultPrevented).toBe(false)

    await act(async () => btn.click())
    expect(onRemove).toHaveBeenCalledTimes(1)
  })

  test("[local.token.disabled-suppresses-remove] hides remove button, sets disabled markers, and ignores clicks", async () => {
    const onRemove = vi.fn()
    await mount(
      <Token disabled onRemove={onRemove} removeLabel="Remove spacing-md">
        spacing-md
      </Token>,
    )
    const token = container.querySelector<HTMLElement>('[data-slot="token"]')!
    expect(token.hasAttribute("data-disabled")).toBe(true)
    expect(token.getAttribute("aria-disabled")).toBe("true")
    expect(container.querySelector('[data-slot="token-remove"]')).toBeNull()
    await act(async () => token.click())
    expect(onRemove).not.toHaveBeenCalled()
  })

  test("[local.token.remove-focus-handoff] returns focus to field or hands off to adjacent token without dropping to body", async () => {
    await mount(<Tokenizer aria-label="Tokens" defaultValue={["alpha", "beta", "gamma"]} />)
    const removeAlpha = container.querySelector<HTMLButtonElement>('[aria-label="Remove alpha"]')!
    act(() => removeAlpha.focus())
    await act(async () => removeAlpha.click())
    expect(container.querySelectorAll('[data-slot="token"]')).toHaveLength(2)
    expect(document.activeElement).toBe(container.querySelector('[data-slot="tokenizer-input"]'))

    function TokenList() {
      const [items, setItems] = React.useState(["one", "two", "three"])
      const listRef = React.useRef<HTMLDivElement>(null)
      const fallbackRef = React.useRef<HTMLButtonElement>(null)
      const removeAt = (index: number) => {
        const next = items.filter((_, i) => i !== index)
        setItems(next)
        queueMicrotask(() => {
          const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[data-slot="token-remove"]') ?? []
          const target = buttons[Math.min(index, buttons.length - 1)] ?? fallbackRef.current
          target?.focus()
        })
      }
      return (
        <div ref={listRef}>
          {items.map((item, index) => (
            <Token key={item} onRemove={() => removeAt(index)} removeLabel={`Remove ${item}`}>
              {item}
            </Token>
          ))}
          <button ref={fallbackRef} type="button">Add token</button>
        </div>
      )
    }
    await mount(<TokenList />)
    const removeOne = container.querySelector<HTMLButtonElement>('[aria-label="Remove one"]')!
    act(() => removeOne.focus())
    await act(async () => removeOne.click())
    await act(async () => Promise.resolve())
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Remove two")
  })
})
