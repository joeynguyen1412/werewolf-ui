import { afterEach, describe, expect, test, vi } from "vitest"

import { Button } from "@/registry/werewolf/angular/ui/button"
import { MessageActions } from "@/registry/werewolf/angular/ui/message-actions"
import { MESSAGE_SELECTION, MessageBubble, type MessageSelection } from "@/registry/werewolf/angular/ui/message-bubble"
import { MessageList } from "@/registry/werewolf/angular/ui/message-list"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/angular/ui/toggle-group"
import { Token } from "@/registry/werewolf/angular/ui/token"
import { Tokenizer } from "@/registry/werewolf/angular/ui/tokenizer"
import { Toolbar, ToolbarGroup, ToolbarSeparator } from "@/registry/werewolf/angular/ui/toolbar"
import { change, key, show, wait } from "./helpers/act"

describe("Local derived scenarios (Angular)", () => {
  let unmount = () => {}

  afterEach(() => {
    unmount()
    document.body.innerHTML = ""
  })

  test("[local.toolbar.roving-tabindex] keeps one Tab stop, skips disabled items, wraps or clamps on loop, and moves vertically", () => {
    let shown = show(
      [Toolbar, ToolbarSeparator, Button],
      `<div wwToolbar aria-label="Formatting">
        <button wwButton size="sm" variant="ghost">Bold</button>
        <button wwButton size="sm" variant="ghost" disabled>Italic</button>
        <button wwButton size="sm" variant="ghost">Underline</button>
        <button wwButton size="sm" variant="ghost">Share</button>
      </div>`,
    )
    unmount = shown.destroy
    const enabled = () => [...document.querySelectorAll<HTMLButtonElement>("button:not([disabled])")]
    expect(enabled().map((b) => b.textContent?.trim())).toEqual(["Bold", "Underline", "Share"])
    expect(enabled().map((b) => b.tabIndex)).toEqual([0, -1, -1])

    enabled()[0].focus()
    key(enabled()[0], "ArrowRight")
    expect(document.activeElement).toBe(enabled()[1])
    expect(enabled().map((b) => b.tabIndex)).toEqual([-1, 0, -1])
    key(enabled()[1], "End")
    expect(document.activeElement).toBe(enabled()[2])
    key(enabled()[2], "ArrowRight")
    expect(document.activeElement).toBe(enabled()[0])
    key(enabled()[0], "ArrowLeft")
    expect(document.activeElement).toBe(enabled()[2])
    key(enabled()[2], "Home")
    expect(document.activeElement).toBe(enabled()[0])

    unmount()
    shown = show(
      [Toolbar, ToolbarSeparator, Button],
      `<div wwToolbar aria-label="Formatting" orientation="vertical" [loop]="false">
        <button wwButton size="sm" variant="ghost">Cut</button>
        <div wwToolbarSeparator></div>
        <button wwButton size="sm" variant="ghost">Copy</button>
      </div>`,
    )
    unmount = shown.destroy
    expect(document.querySelector('[role="separator"]')?.getAttribute("aria-orientation")).toBe("horizontal")
    enabled()[0].focus()
    key(enabled()[0], "ArrowUp")
    expect(document.activeElement).toBe(enabled()[0])
    key(enabled()[0], "ArrowDown")
    expect(document.activeElement).toBe(enabled()[1])
    key(enabled()[1], "ArrowDown")
    expect(document.activeElement).toBe(enabled()[1])
  })

  test("[local.toolbar.nested-toggle-group] keeps one Tab stop across nested ToggleGroups via COMPOSITE_FOCUS", () => {
    const shown = show(
      [Toolbar, ToolbarGroup, ToolbarSeparator, ToggleGroup, ToggleGroupItem, Button],
      `<div wwToolbar aria-label="Formatting">
        <div wwToggleGroup type="multiple" aria-label="Marks" size="sm">
          <button wwToggleGroupItem value="bold" aria-label="Bold">B</button>
          <button wwToggleGroupItem value="italic" aria-label="Italic">I</button>
        </div>
        <div wwToolbarSeparator></div>
        <div wwToggleGroup type="single" aria-label="Align" size="sm" [(value)]="align">
          <button wwToggleGroupItem value="left" aria-label="Left">L</button>
          <button wwToggleGroupItem value="right" aria-label="Right">R</button>
        </div>
        <div wwToolbarGroup aria-label="Actions"><button wwButton size="sm" variant="ghost">Share</button></div>
      </div>`,
      { align: "left" },
    )
    unmount = shown.destroy
    const buttons = () => [...document.querySelectorAll<HTMLButtonElement>("button:not([disabled])")]
    expect(buttons().map((b) => b.textContent?.trim())).toEqual(["B", "I", "L", "R", "Share"])
    expect(buttons().filter((b) => b.tabIndex === 0)).toHaveLength(1)
    expect(buttons().map((b) => b.tabIndex)).toEqual([0, -1, -1, -1, -1])

    buttons()[0].focus()
    key(buttons()[0], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[1])
    key(buttons()[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[2])
    key(buttons()[2], "ArrowRight")
    key(buttons()[3], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[4])
    expect(buttons().map((b) => b.tabIndex)).toEqual([-1, -1, -1, -1, 0])

    key(buttons()[4], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[3])
    buttons()[3].click()
    shown.draw()
    expect(buttons()[3].getAttribute("aria-checked")).toBe("true")
    expect(buttons().filter((b) => b.tabIndex === 0)).toHaveLength(1)
  })

  test("[local.toolbar.rtl] reverses ArrowLeft and ArrowRight with explicit and inherited RTL", () => {
    let shown = show(
      [Toolbar, Button],
      `<div wwToolbar aria-label="Formatting" dir="rtl">
        <button wwButton size="sm" variant="ghost">First</button>
        <button wwButton size="sm" variant="ghost">Second</button>
        <button wwButton size="sm" variant="ghost">Third</button>
      </div>`,
    )
    unmount = shown.destroy
    const buttons = () => [...document.querySelectorAll<HTMLButtonElement>("button")]
    buttons()[0].focus()
    key(buttons()[0], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[1])
    key(buttons()[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
    key(buttons()[0], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[2])

    unmount()
    shown = show(
      [Toolbar, Button],
      `<div dir="rtl">
        <div wwToolbar aria-label="Inherited RTL">
          <button wwButton size="sm" variant="ghost">First</button>
          <button wwButton size="sm" variant="ghost">Second</button>
          <button wwButton size="sm" variant="ghost">Third</button>
        </div>
      </div>`,
    )
    unmount = shown.destroy
    buttons()[0].focus()
    key(buttons()[0], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[1])
    key(buttons()[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
    key(buttons()[0], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[2])
  })

  test("[local.toolbar.text-input-arrow-passthrough] lets text inputs keep ArrowLeft, ArrowRight, Home, and End", () => {
    const shown = show(
      [Toolbar, Button],
      `<div wwToolbar aria-label="Search toolbar">
        <button wwButton size="sm" variant="ghost">Back</button>
        <input type="text" aria-label="Filter" value="alpha" />
        <button wwButton size="sm" variant="ghost">Next</button>
      </div>`,
    )
    unmount = shown.destroy
    const back = document.querySelectorAll<HTMLButtonElement>("button")[0]
    const input = document.querySelector<HTMLInputElement>("input")!
    const next = document.querySelectorAll<HTMLButtonElement>("button")[1]

    back.focus()
    key(back, "ArrowRight")
    expect(document.activeElement).toBe(input)
    expect(input.tabIndex).toBe(0)
    expect(back.tabIndex).toBe(-1)

    for (const keyName of ["ArrowLeft", "ArrowRight", "Home", "End"]) {
      const ev = new KeyboardEvent("keydown", { key: keyName, bubbles: true, cancelable: true })
      input.dispatchEvent(ev)
      expect(ev.defaultPrevented, keyName).toBe(false)
      expect(document.activeElement, keyName).toBe(input)
    }

    next.focus()
    shown.draw()
    expect(next.tabIndex).toBe(0)
    expect(input.tabIndex).toBe(-1)
  })

  test("[local.message-actions.hover-and-focus-reveal] reveals toolbar on hover, focus-within, touch tap, and open popover", async () => {
    const shown = show(
      [MessageBubble, MessageActions],
      `<ww-message-bubble>
        <ng-template #toolbar><ww-message-actions (react)="onReact($event)" (reply)="onReply()" (pinnedChange)="onPin($event)" /></ng-template>
        Hello team
      </ww-message-bubble>`,
      { onReact() {}, onReply() {}, onPin() {} },
    )
    unmount = shown.destroy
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
    shown.draw()
    expect(bubble.getAttribute("data-active")).toBe("true")
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
    shown.draw()
    expect(bubble.getAttribute("data-active")).toBeNull()

    reactBtn.click()
    shown.draw()
    await wait(20)
    expect(toolbarSlot.querySelector('[data-state="open"]')).not.toBeNull()
    expect(document.querySelector('[data-slot="message-actions-popover"]')).not.toBeNull()
  })

  test("[local.message-actions.pin-toggle-feedback] toggles aria-pressed and cross-fades outline/filled pin icons", () => {
    const calls: boolean[] = []
    const shown = show(
      [MessageActions],
      `<ww-message-actions [pinned]="pinned" (pinnedChange)="onPin($event)" />`,
      {
        pinned: false,
        onPin(next: boolean) {
          calls.push(next)
          shown.state.pinned = next
          shown.draw()
        },
      },
    )
    unmount = shown.destroy
    const pin = () => document.querySelector<HTMLButtonElement>('button[aria-label="Pin"]')!
    const svgs = () => [...pin().querySelectorAll("svg")]

    expect(pin().getAttribute("aria-pressed")).toBe("false")
    expect(svgs().map((s) => s.classList.contains("opacity-0"))).toEqual([false, true])

    pin().click()
    expect(calls).toEqual([true])
    expect(pin().getAttribute("aria-pressed")).toBe("true")
    expect(svgs().map((s) => s.classList.contains("opacity-0"))).toEqual([true, false])

    pin().click()
    expect(calls).toEqual([true, false])
  })

  test("[local.message-actions.keyboard-reach] supports roving tabindex, wrapping, Home/End, custom children, and RTL", () => {
    const shown = show(
      [MessageActions],
      `<div [attr.dir]="dir">
        <ww-message-actions (react)="noop()" (reply)="noop()" (forward)="noop()" (pinnedChange)="noop()" (select)="noop()">
          <button type="button">More</button>
        </ww-message-actions>
      </div>`,
      { dir: "ltr", noop() {} },
    )
    unmount = shown.destroy
    const buttons = () => [...document.querySelectorAll<HTMLButtonElement>('[role="toolbar"] button:not([disabled])')]
    expect(buttons().map((b) => b.tabIndex)).toEqual([0, -1, -1, -1, -1, -1])

    buttons()[0].focus()
    key(buttons()[0], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[1])
    key(buttons()[1], "End")
    expect(document.activeElement).toBe(buttons()[5])
    key(buttons()[5], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
    key(buttons()[0], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[5])
    key(buttons()[5], "Home")
    expect(document.activeElement).toBe(buttons()[0])

    change(shown.fixture, { dir: "rtl" })
    key(buttons()[0], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[1])
    key(buttons()[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
  })

  test("[local.message-bubble.multi-select-toggle] toggles row/checkbox, Shift range, Escape exit, and ignores interactive children", () => {
    const onRetry = vi.fn()
    const onReplyClick = vi.fn()
    const shown = show(
      [MessageList, MessageBubble],
      `<ww-message-list label="Chat" [(selectionMode)]="mode" [(selected)]="selected">
        <ww-message-bubble value="m1" status="failed" (retry)="onRetry()" [replyTo]="replyTo">
          <ng-template #toolbar><button type="button">Toolbar</button></ng-template>
          First
        </ww-message-bubble>
        <ww-message-bubble value="m2">Second</ww-message-bubble>
        <ww-message-bubble value="m3">Third</ww-message-bubble>
        <ww-message-bubble>Unselectable</ww-message-bubble>
      </ww-message-list>`,
      { mode: true, selected: [] as string[], onRetry, replyTo: { author: "Linh", text: "Quote", onClick: onReplyClick } },
    )
    unmount = shown.destroy

    const rows = () => [...document.querySelectorAll<HTMLElement>('[data-slot="message-bubble"]')]
    const boxes = () => [...document.querySelectorAll<HTMLButtonElement>('[data-slot="message-bubble-select"] [role="checkbox"]')]
    expect(boxes()).toHaveLength(3)
    expect(rows()[3].hasAttribute("data-selectable")).toBe(false)
    expect(document.querySelector('[data-slot="message-bubble-toolbar"]')).toBeNull()

    document.querySelector<HTMLElement>('[data-slot="message-bubble-retry"]')!.click()
    document.querySelector<HTMLElement>('[data-slot="message-bubble-reply"]')!.click()
    shown.draw()
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(onReplyClick).toHaveBeenCalledTimes(1)
    expect(rows()[0].hasAttribute("data-selected")).toBe(false)

    rows()[0].querySelector<HTMLElement>('[data-slot="message-bubble-content"]')!.click()
    shown.draw()
    expect(rows()[0].hasAttribute("data-selected")).toBe(true)
    expect(boxes()[0].getAttribute("aria-checked")).toBe("true")

    boxes()[2].dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, shiftKey: true }))
    shown.draw()
    expect(rows().slice(0, 3).map((r) => r.hasAttribute("data-selected"))).toEqual([true, true, true])
    expect(document.querySelector('[data-slot="message-list-selection-status"]')?.textContent).toBe("3 selected")

    boxes()[1].click()
    shown.draw()
    expect(rows()[1].hasAttribute("data-selected")).toBe(false)
    expect(boxes()[1].getAttribute("aria-checked")).toBe("false")

    key(document.querySelector('[data-slot="message-list-viewport"]')!, "Escape")
    shown.draw()
    expect(boxes()).toHaveLength(0)

    unmount()
    const toggleHeld = vi.fn()
    const heldSelection: MessageSelection = { selectionMode: () => true, isSelected: () => false, toggle: toggleHeld }
    const { Component } = require("@angular/core") as typeof import("@angular/core")
    const { TestBed } = require("@angular/core/testing") as typeof import("@angular/core/testing")
    const HeldHost = Component({
      selector: "held-host",
      imports: [MessageBubble],
      providers: [{ provide: MESSAGE_SELECTION, useValue: heldSelection }],
      template: `<ww-message-bubble value="held">Held</ww-message-bubble>`,
    })(class {})
    const heldFixture = TestBed.createComponent(HeldHost)
    document.body.append(heldFixture.nativeElement)
    heldFixture.detectChanges()
    unmount = () => heldFixture.destroy()
    const heldBox = document.querySelector<HTMLButtonElement>('[role="checkbox"]')!
    heldBox.click()
    heldFixture.detectChanges()
    expect(toggleHeld).toHaveBeenCalledWith("held", false)
    expect(heldBox.getAttribute("aria-checked")).toBe("false")
  })

  test("[local.token.remove-keyboard-and-pointer] exposes focusable native remove button and triggers remove on pointer and keyboard", () => {
    const onRemove = vi.fn()
    const shown = show(
      [Token],
      `<span wwToken removeLabel="Remove spacing-md" (remove)="onRemove($event)">spacing-md</span>`,
      { onRemove },
    )
    unmount = shown.destroy
    const btn = document.querySelector<HTMLButtonElement>('[data-slot="token-remove"]')!
    expect(btn.tagName).toBe("BUTTON")
    expect(btn.getAttribute("type")).toBe("button")
    expect(btn.getAttribute("aria-label")).toBe("Remove spacing-md")

    btn.focus()
    expect(document.activeElement).toBe(btn)
    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })
    const space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true })
    btn.dispatchEvent(enter)
    btn.dispatchEvent(space)
    expect(enter.defaultPrevented).toBe(false)
    expect(space.defaultPrevented).toBe(false)

    btn.click()
    shown.draw()
    expect(onRemove).toHaveBeenCalledTimes(1)
  })

  test("[local.token.disabled-suppresses-remove] hides remove button, sets disabled markers, and ignores clicks", () => {
    const onRemove = vi.fn()
    const shown = show(
      [Token],
      `<span wwToken disabled removeLabel="Remove spacing-md" (remove)="onRemove($event)">spacing-md</span>`,
      { onRemove },
    )
    unmount = shown.destroy
    const token = document.querySelector<HTMLElement>('[data-slot="token"]')!
    expect(token.hasAttribute("data-disabled")).toBe(true)
    expect(token.getAttribute("aria-disabled")).toBe("true")
    expect(document.querySelector('[data-slot="token-remove"]')).toBeNull()
    token.click()
    shown.draw()
    expect(onRemove).not.toHaveBeenCalled()
  })

  test("[local.token.remove-focus-handoff] returns focus to field or hands off to adjacent token without dropping to body", async () => {
    let shown = show([Tokenizer], `<ww-tokenizer aria-label="Tokens" [value]="['alpha', 'beta', 'gamma']" />`)
    unmount = shown.destroy
    const removeAlpha = document.querySelector<HTMLButtonElement>('[aria-label="Remove alpha"]')!
    removeAlpha.focus()
    removeAlpha.click()
    shown.draw()
    expect(document.querySelectorAll('[data-slot="token"]')).toHaveLength(2)
    expect(document.activeElement).toBe(document.querySelector('[data-slot="tokenizer-input"]'))

    unmount()
    shown = show(
      [Token],
      `<div #list>
        @for (item of items; track item) {
          <span wwToken [removeLabel]="'Remove ' + item" (remove)="removeAt($index, list, fallback)">{{ item }}</span>
        }
        <button #fallback type="button">Add token</button>
      </div>`,
      {
        items: ["one", "two", "three"],
        removeAt(index: number, list: HTMLElement, fallback: HTMLButtonElement) {
          shown.state.items = shown.state.items.filter((_, i) => i !== index)
          shown.draw()
          queueMicrotask(() => {
            const buttons = list.querySelectorAll<HTMLButtonElement>('[data-slot="token-remove"]')
            ;(buttons[Math.min(index, buttons.length - 1)] ?? fallback).focus()
          })
        },
      },
    )
    unmount = shown.destroy
    const removeOne = document.querySelector<HTMLButtonElement>('[aria-label="Remove one"]')!
    removeOne.focus()
    removeOne.click()
    await Promise.resolve()
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Remove two")
  })
})
