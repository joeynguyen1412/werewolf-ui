import { afterEach, describe, expect, test, vi } from "vitest"
import { computed, defineComponent, h, nextTick, provide, ref } from "vue"
import { mount, type VueWrapper } from "@vue/test-utils"

import { Button } from "@/registry/werewolf/vue/ui/button"
import { MessageActions } from "@/registry/werewolf/vue/ui/message-actions"
import { MessageBubble, messageSelectionKey } from "@/registry/werewolf/vue/ui/message-bubble"
import { MessageList } from "@/registry/werewolf/vue/ui/message-list"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/vue/ui/toggle-group"
import { Token } from "@/registry/werewolf/vue/ui/token"
import { Tokenizer } from "@/registry/werewolf/vue/ui/tokenizer"
import { Toolbar, ToolbarGroup, ToolbarSeparator } from "@/registry/werewolf/vue/ui/toolbar"

describe("Local derived scenarios (Vue)", () => {
  let wrapper: VueWrapper | undefined

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    document.body.innerHTML = ""
  })

  const press = async (target: Element, key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
    target.dispatchEvent(event)
    await nextTick()
    return event
  }

  test("[local.toolbar.roving-tabindex] keeps one Tab stop, skips disabled items, wraps or clamps on loop, and moves vertically", async () => {
    wrapper = mount(
      () =>
        h(Toolbar, { "aria-label": "Formatting" }, () => [
          h(Button, { size: "sm", variant: "ghost" }, () => "Bold"),
          h(Button, { size: "sm", variant: "ghost", disabled: true }, () => "Italic"),
          h(Button, { size: "sm", variant: "ghost" }, () => "Underline"),
          h(Button, { size: "sm", variant: "ghost" }, () => "Share"),
        ]),
      { attachTo: document.body },
    )
    await nextTick()
    const enabled = () => [...document.querySelectorAll<HTMLButtonElement>("button:not([disabled])")]
    expect(enabled().map((b) => b.textContent)).toEqual(["Bold", "Underline", "Share"])
    expect(enabled().map((b) => b.tabIndex)).toEqual([0, -1, -1])

    enabled()[0].focus()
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
    wrapper.unmount()

    wrapper = mount(
      () =>
        h(Toolbar, { "aria-label": "Formatting", orientation: "vertical", loop: false }, () => [
          h(Button, { size: "sm", variant: "ghost" }, () => "Cut"),
          h(ToolbarSeparator),
          h(Button, { size: "sm", variant: "ghost" }, () => "Copy"),
        ]),
      { attachTo: document.body },
    )
    await nextTick()
    expect(document.querySelector('[role="separator"]')?.getAttribute("aria-orientation")).toBe("horizontal")
    enabled()[0].focus()
    await press(enabled()[0], "ArrowUp")
    expect(document.activeElement).toBe(enabled()[0])
    await press(enabled()[0], "ArrowDown")
    expect(document.activeElement).toBe(enabled()[1])
    await press(enabled()[1], "ArrowDown")
    expect(document.activeElement).toBe(enabled()[1])
  })

  test("[local.toolbar.nested-toggle-group] keeps one Tab stop across nested ToggleGroups via CompositeFocusContext", async () => {
    wrapper = mount(
      () =>
        h(Toolbar, { "aria-label": "Formatting" }, () => [
          h(ToggleGroup, { type: "multiple", "aria-label": "Marks", size: "sm" }, () => [
            h(ToggleGroupItem, { value: "bold", "aria-label": "Bold" }, () => "B"),
            h(ToggleGroupItem, { value: "italic", "aria-label": "Italic" }, () => "I"),
          ]),
          h(ToolbarSeparator),
          h(ToggleGroup, { type: "single", "aria-label": "Align", size: "sm", defaultValue: "left" }, () => [
            h(ToggleGroupItem, { value: "left", "aria-label": "Left" }, () => "L"),
            h(ToggleGroupItem, { value: "right", "aria-label": "Right" }, () => "R"),
          ]),
          h(ToolbarGroup, { "aria-label": "Actions" }, () => h(Button, { size: "sm", variant: "ghost" }, () => "Share")),
        ]),
      { attachTo: document.body },
    )
    await nextTick()
    const buttons = () => [...document.querySelectorAll<HTMLButtonElement>("button:not([disabled])")]
    expect(buttons().map((b) => b.textContent)).toEqual(["B", "I", "L", "R", "Share"])
    expect(buttons().filter((b) => b.tabIndex === 0)).toHaveLength(1)
    expect(buttons().map((b) => b.tabIndex)).toEqual([0, -1, -1, -1, -1])

    buttons()[0].focus()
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
    buttons()[3].click()
    await nextTick()
    expect(buttons()[3].getAttribute("aria-checked")).toBe("true")
    expect(buttons().filter((b) => b.tabIndex === 0)).toHaveLength(1)
  })

  test("[local.toolbar.rtl] reverses ArrowLeft and ArrowRight with explicit and inherited RTL", async () => {
    wrapper = mount(
      () =>
        h(Toolbar, { "aria-label": "Formatting", dir: "rtl" }, () => [
          h(Button, { size: "sm", variant: "ghost" }, () => "First"),
          h(Button, { size: "sm", variant: "ghost" }, () => "Second"),
          h(Button, { size: "sm", variant: "ghost" }, () => "Third"),
        ]),
      { attachTo: document.body },
    )
    await nextTick()
    const buttons = () => [...document.querySelectorAll<HTMLButtonElement>("button")]
    buttons()[0].focus()
    await press(buttons()[0], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[1])
    await press(buttons()[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
    await press(buttons()[0], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[2])
    wrapper.unmount()

    wrapper = mount(
      () =>
        h("div", { dir: "rtl" }, [
          h(Toolbar, { "aria-label": "Inherited RTL" }, () => [
            h(Button, { size: "sm", variant: "ghost" }, () => "First"),
            h(Button, { size: "sm", variant: "ghost" }, () => "Second"),
            h(Button, { size: "sm", variant: "ghost" }, () => "Third"),
          ]),
        ]),
      { attachTo: document.body },
    )
    await nextTick()
    buttons()[0].focus()
    await press(buttons()[0], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[1])
    await press(buttons()[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
    await press(buttons()[0], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[2])
  })

  test("[local.toolbar.text-input-arrow-passthrough] lets text inputs keep ArrowLeft, ArrowRight, Home, and End", async () => {
    wrapper = mount(
      () =>
        h(Toolbar, { "aria-label": "Search toolbar" }, () => [
          h(Button, { size: "sm", variant: "ghost" }, () => "Back"),
          h("input", { type: "text", "aria-label": "Filter", value: "alpha" }),
          h(Button, { size: "sm", variant: "ghost" }, () => "Next"),
        ]),
      { attachTo: document.body },
    )
    await nextTick()
    const back = document.querySelectorAll<HTMLButtonElement>("button")[0]
    const input = document.querySelector<HTMLInputElement>("input")!
    const next = document.querySelectorAll<HTMLButtonElement>("button")[1]

    back.focus()
    await press(back, "ArrowRight")
    expect(document.activeElement).toBe(input)
    expect(input.tabIndex).toBe(0)
    expect(back.tabIndex).toBe(-1)

    for (const keyName of ["ArrowLeft", "ArrowRight", "Home", "End"]) {
      const ev = await press(input, keyName)
      expect(ev.defaultPrevented, keyName).toBe(false)
      expect(document.activeElement, keyName).toBe(input)
    }

    next.focus()
    await nextTick()
    expect(next.tabIndex).toBe(0)
    expect(input.tabIndex).toBe(-1)
  })

  test("[local.message-actions.hover-and-focus-reveal] reveals toolbar on hover, focus-within, touch tap, and open popover", async () => {
    wrapper = mount(
      () =>
        h(
          MessageBubble,
          null,
          {
            default: () => "Hello team",
            toolbar: () => h(MessageActions, { onReact: () => {}, onReply: () => {}, onPinnedChange: () => {} }),
          },
        ),
      { attachTo: document.body },
    )
    await nextTick()
    const bubble = document.querySelector<HTMLElement>('[data-slot="message-bubble"]')!
    const content = document.querySelector<HTMLElement>('[data-slot="message-bubble-content"]')!
    const toolbarSlot = document.querySelector<HTMLElement>('[data-slot="message-bubble-toolbar"]')!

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
    reactBtn.focus()
    expect(document.activeElement).toBe(reactBtn)

    content.dispatchEvent(Object.assign(new MouseEvent("pointerup", { bubbles: true }), { pointerType: "touch" }))
    await nextTick()
    expect(bubble.getAttribute("data-active")).toBe("true")
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
    await nextTick()
    expect(bubble.getAttribute("data-active")).toBeNull()

    reactBtn.click()
    for (let i = 0; i < 20 && !document.querySelector('[data-slot="message-actions-popover"]'); i++) {
      await new Promise((r) => setTimeout(r, 10))
    }
    expect(toolbarSlot.querySelector('[data-state="open"]')).not.toBeNull()
    expect(document.querySelector('[data-slot="message-actions-popover"]')).not.toBeNull()
  })

  test("[local.message-actions.pin-toggle-feedback] toggles aria-pressed and cross-fades outline/filled pin icons", async () => {
    const pinned = ref(false)
    const calls: boolean[] = []
    wrapper = mount(
      () =>
        h(MessageActions, {
          pinned: pinned.value,
          onPinnedChange: (next: boolean) => {
            calls.push(next)
            pinned.value = next
          },
        }),
      { attachTo: document.body },
    )
    await nextTick()
    const pin = () => document.querySelector<HTMLButtonElement>('button[aria-label="Pin"]')!
    const svgs = () => [...pin().querySelectorAll("svg")]

    expect(pin().getAttribute("aria-pressed")).toBe("false")
    expect(svgs().map((s) => s.classList.contains("opacity-0"))).toEqual([false, true])

    pin().click()
    await nextTick()
    expect(calls).toEqual([true])
    expect(pin().getAttribute("aria-pressed")).toBe("true")
    expect(svgs().map((s) => s.classList.contains("opacity-0"))).toEqual([true, false])

    pin().click()
    await nextTick()
    expect(calls).toEqual([true, false])
  })

  test("[local.message-actions.keyboard-reach] supports roving tabindex, wrapping, Home/End, custom children, and RTL", async () => {
    const dir = ref<"ltr" | "rtl">("ltr")
    wrapper = mount(
      () =>
        h("div", { dir: dir.value }, [
          h(
            MessageActions,
            { onReact: () => {}, onReply: () => {}, onForward: () => {}, onPinnedChange: () => {}, onSelect: () => {} },
            () => h("button", { type: "button" }, "More"),
          ),
        ]),
      { attachTo: document.body },
    )
    await nextTick()
    const buttons = () => [...document.querySelectorAll<HTMLButtonElement>('[role="toolbar"] button:not([disabled])')]
    expect(buttons().map((b) => b.tabIndex)).toEqual([0, -1, -1, -1, -1, -1])

    buttons()[0].focus()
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

    dir.value = "rtl"
    await nextTick()
    await press(buttons()[0], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[1])
    await press(buttons()[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
  })

  test("[local.message-bubble.multi-select-toggle] toggles row/checkbox, Shift range, Escape exit, and ignores interactive children", async () => {
    const onRetry = vi.fn()
    const onReplyClick = vi.fn()
    const mode = ref(true)
    const selected = ref<string[]>([])
    wrapper = mount(
      () =>
        h(
          MessageList,
          {
            label: "Chat",
            selectionMode: mode.value,
            "onUpdate:selectionMode": (next: boolean) => (mode.value = next),
            selected: selected.value,
            "onUpdate:selected": (next: string[] | undefined) => (selected.value = next ?? []),
          },
          () => [
            h(
              MessageBubble,
              { value: "m1", status: "failed", onRetry, replyTo: { author: "Linh", text: "Quote", onClick: onReplyClick } },
              { default: () => "First", toolbar: () => h("button", { type: "button" }, "Toolbar") },
            ),
            h(MessageBubble, { value: "m2" }, () => "Second"),
            h(MessageBubble, { value: "m3" }, () => "Third"),
            h(MessageBubble, null, () => "Unselectable"),
          ],
        ),
      { attachTo: document.body },
    )
    await nextTick()

    const rows = () => [...document.querySelectorAll<HTMLElement>('[data-slot="message-bubble"]')]
    const boxes = () => [...document.querySelectorAll<HTMLButtonElement>('[data-slot="message-bubble-select"] [role="checkbox"]')]
    expect(boxes()).toHaveLength(3)
    expect(rows()[3].hasAttribute("data-selectable")).toBe(false)
    expect(document.querySelector('[data-slot="message-bubble-toolbar"]')).toBeNull()

    document.querySelector<HTMLElement>('[data-slot="message-bubble-retry"]')!.click()
    document.querySelector<HTMLElement>('[data-slot="message-bubble-reply"]')!.click()
    await nextTick()
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(onReplyClick).toHaveBeenCalledTimes(1)
    expect(rows()[0].hasAttribute("data-selected")).toBe(false)

    rows()[0].querySelector<HTMLElement>('[data-slot="message-bubble-content"]')!.click()
    await nextTick()
    expect(rows()[0].hasAttribute("data-selected")).toBe(true)
    expect(boxes()[0].getAttribute("aria-checked")).toBe("true")

    boxes()[2].dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, shiftKey: true }))
    await nextTick()
    expect(rows().slice(0, 3).map((r) => r.hasAttribute("data-selected"))).toEqual([true, true, true])
    expect(document.querySelector('[data-slot="message-list-selection-status"]')?.textContent).toBe("3 selected")

    boxes()[1].click()
    await nextTick()
    expect(rows()[1].hasAttribute("data-selected")).toBe(false)
    expect(boxes()[1].getAttribute("aria-checked")).toBe("false")

    await press(document.querySelector('[data-slot="message-list-viewport"]')!, "Escape")
    expect(boxes()).toHaveLength(0)
    wrapper.unmount()

    const toggleHeld = vi.fn()
    const HeldHost = defineComponent({
      setup() {
        provide(
          messageSelectionKey,
          computed(() => ({ selectionMode: true, isSelected: () => false, toggle: toggleHeld })),
        )
        return () => h(MessageBubble, { value: "held" }, () => "Held")
      },
    })
    wrapper = mount(HeldHost, { attachTo: document.body })
    await nextTick()
    const heldBox = document.querySelector<HTMLButtonElement>('[role="checkbox"]')!
    heldBox.click()
    await nextTick()
    expect(toggleHeld).toHaveBeenCalledWith("held", false)
    expect(heldBox.getAttribute("aria-checked")).toBe("false")
  })

  test("[local.token.remove-keyboard-and-pointer] exposes focusable native remove button and triggers remove on pointer and keyboard", async () => {
    const onRemove = vi.fn()
    wrapper = mount(() => h(Token, { removeLabel: "Remove spacing-md", onRemove }, () => "spacing-md"), { attachTo: document.body })
    const btn = document.querySelector<HTMLButtonElement>('[data-slot="token-remove"]')!
    expect(btn.tagName).toBe("BUTTON")
    expect(btn.getAttribute("type")).toBe("button")
    expect(btn.getAttribute("aria-label")).toBe("Remove spacing-md")

    btn.focus()
    expect(document.activeElement).toBe(btn)
    const enter = await press(btn, "Enter")
    const space = await press(btn, " ")
    expect(enter.defaultPrevented).toBe(false)
    expect(space.defaultPrevented).toBe(false)

    btn.click()
    await nextTick()
    expect(onRemove).toHaveBeenCalledTimes(1)
  })

  test("[local.token.disabled-suppresses-remove] hides remove button, sets disabled markers, and ignores clicks", async () => {
    const onRemove = vi.fn()
    wrapper = mount(() => h(Token, { disabled: true, removeLabel: "Remove spacing-md", onRemove }, () => "spacing-md"), { attachTo: document.body })
    const token = document.querySelector<HTMLElement>('[data-slot="token"]')!
    expect(token.hasAttribute("data-disabled")).toBe(true)
    expect(token.getAttribute("aria-disabled")).toBe("true")
    expect(document.querySelector('[data-slot="token-remove"]')).toBeNull()
    token.click()
    await nextTick()
    expect(onRemove).not.toHaveBeenCalled()
  })

  test("[local.token.remove-focus-handoff] returns focus to field or hands off to adjacent token without dropping to body", async () => {
    wrapper = mount(() => h(Tokenizer, { "aria-label": "Tokens", defaultValue: ["alpha", "beta", "gamma"] }), { attachTo: document.body })
    const removeAlpha = document.querySelector<HTMLButtonElement>('[aria-label="Remove alpha"]')!
    removeAlpha.focus()
    removeAlpha.click()
    await nextTick()
    expect(document.querySelectorAll('[data-slot="token"]')).toHaveLength(2)
    expect(document.activeElement).toBe(document.querySelector('[data-slot="tokenizer-input"]'))
    wrapper.unmount()

    const TokenList = defineComponent({
      setup() {
        const items = ref(["one", "two", "three"])
        const listRef = ref<HTMLElement | null>(null)
        const fallbackRef = ref<HTMLButtonElement | null>(null)
        const removeAt = (index: number) => {
          items.value = items.value.filter((_, i) => i !== index)
          nextTick(() => {
            const buttons = listRef.value?.querySelectorAll<HTMLButtonElement>('[data-slot="token-remove"]') ?? []
            const target = buttons[Math.min(index, buttons.length - 1)] ?? fallbackRef.value
            target?.focus()
          })
        }
        return () =>
          h("div", { ref: listRef }, [
            ...items.value.map((item, index) => h(Token, { key: item, removeLabel: `Remove ${item}`, onRemove: () => removeAt(index) }, () => item)),
            h("button", { ref: fallbackRef, type: "button" }, "Add token"),
          ])
      },
    })
    wrapper = mount(TokenList, { attachTo: document.body })
    const removeOne = document.querySelector<HTMLButtonElement>('[aria-label="Remove one"]')!
    removeOne.focus()
    removeOne.click()
    await nextTick()
    await nextTick()
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Remove two")
  })
})
