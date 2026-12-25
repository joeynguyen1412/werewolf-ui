import { expect, test } from "vitest"

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/angular/ui/alert-dialog"
import { ColorPicker } from "@/registry/werewolf/angular/ui/color-picker"
import { Combobox, ComboboxItem } from "@/registry/werewolf/angular/ui/combobox"
import { Command, CommandGroup, CommandItem } from "@/registry/werewolf/angular/ui/command"
import { List, ListItem } from "@/registry/werewolf/angular/ui/list"
import { OtpInput } from "@/registry/werewolf/angular/ui/otp-input"
import { Slider } from "@/registry/werewolf/angular/ui/slider"
import { Tokenizer } from "@/registry/werewolf/angular/ui/tokenizer"
import { Tree, TreeItem } from "@/registry/werewolf/angular/ui/tree"
import { $, change, show, wait } from "./helpers/act"

// Faults once fixed in the components of another framework, which this one must not bring back.
const shown = (selector: string) => [...document.querySelectorAll(selector)].map((part) => part.textContent!.trim())
const fire = (target: Element, type: string, init: object = {}) => {
  const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), init)
  target.dispatchEvent(event)
  return event
}

const items = (tag: string) => `@for (item of items; track item) {<${tag} [value]="item" [textValue]="item">{{ item }}</${tag}>}`
test.each([
  ["Combobox", [Combobox, ComboboxItem], `<ww-combobox [open]="true" aria-label="c" emptyText="None">${items("ww-combobox-item")}</ww-combobox>`, '[role="option"]'],
  ["Command", [Command, CommandItem], `<ww-command label="c">${items("ww-command-item")}</ww-command>`, '[role="option"]'],
  ["a CommandGroup", [Command, CommandGroup, CommandItem], `<ww-command label="c"><ww-command-group heading="g">${items("ww-command-item")}</ww-command-group></ww-command>`, '[role="option"]'],
  ["Tree", [Tree, TreeItem], `<ww-tree aria-label="t">@for (item of items; track item) {<ww-tree-item [value]="item" [label]="item" />}</ww-tree>`, '[role="treeitem"]'],
  [
    "a TreeItem",
    [Tree, TreeItem],
    `<ww-tree aria-label="t" [expanded]="['top']"><ww-tree-item value="top" label="Top">@for (item of items; track item) {<ww-tree-item [value]="item" [label]="item" />}</ww-tree-item></ww-tree>`,
    '[role="treeitem"][aria-level="2"]',
  ],
])("%s follows the order of its parts", async (_, imports, template, selector) => {
  const { fixture, draw, destroy } = show(imports, template, { items: ["b", "c"] })
  const settle = async () => {
    draw()
    await wait(20)
    draw()
  }
  await settle()
  expect(shown(selector)).toEqual(["b", "c"])
  for (const next of [["a", "b", "c"], ["c", "b", "a"], ["c", "a"]]) {
    change(fixture, { items: next })
    await settle()
    expect(shown(selector)).toEqual(next)
  }
  destroy()
})

test("OtpInput keeps the last digit of a code pasted with a separator", () => {
  const { host, state, draw } = show([OtpInput], `<ww-otp-input aria-label="Code" (valueChange)="changes.push($event)" />`, { changes: [] as string[] })
  const input = $<HTMLInputElement>(host, "input")
  const paste = (text: string) => {
    const event = fire(input, "paste", { clipboardData: { getData: () => text } })
    draw()
    return event
  }
  paste("123-456")
  expect(input.value).toBe("123456")
  expect(state.changes).toEqual(["123456"])
  // A selected part is what the paste replaces.
  input.setSelectionRange(0, 3)
  paste("9 8 7 6")
  expect(input.value).toBe("987456")
  // Text that needs no cleaning is left to the browser.
  expect(paste("123456").defaultPrevented).toBe(false)
})

test("an inline ColorPicker that is disabled can't be reached or changed", () => {
  const { host, state, draw } = show(
    [ColorPicker],
    `<ww-color-picker aria-label="Accent" variant="inline" disabled value="#7c5cff" [swatches]="['#ff0000']" (valueChange)="changes.push($event)" />`,
    { changes: [] as (string | undefined)[] },
  )
  const thumbs = [...host.querySelectorAll('[role="slider"]')]
  expect(thumbs.length).toBe(2)
  for (const thumb of thumbs) {
    expect(thumb.getAttribute("tabindex")).toBeNull()
    expect(thumb.getAttribute("aria-disabled")).toBe("true")
    fire(thumb, "keydown", { key: "ArrowLeft" })
    const track = thumb.parentElement!
    track.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect
    fire(track, "pointerdown", { button: 0, pointerId: 1, clientX: 10, clientY: 10 })
    fire(track, "pointerup", { button: 0, pointerId: 1 })
    draw()
  }
  const field = $<HTMLInputElement>(host, '[data-slot="color-picker-hex"] input')
  expect([field.readOnly, field.tabIndex, field.getAttribute("aria-disabled")]).toEqual([true, -1, "true"])
  expect($<HTMLButtonElement>(host, '[data-slot="color-picker-swatches"] button').disabled).toBe(true)
  expect(state.changes).toEqual([])
})

test("a List row takes the first tap after a touch swipe", () => {
  const { host, state, draw } = show([List, ListItem], `<ul wwList label="Mail"><ww-list-item title="Hello" (press)="presses.push(1)" [trailingActions]="actions" /></ul>`, {
    presses: [] as number[],
    actions: [{ label: "Delete", onPress: () => {} }],
  })
  const row = $(host, '[data-slot="list-swipe-foreground"]')
  const point = (type: string, clientX: number) => fire(row, type, { button: 0, isPrimary: true, pointerId: 1, clientX, clientY: 0 })
  // A short swipe snaps back, and on touch the browser sends no click after it.
  for (const [type, x] of [["pointerdown", 200], ["pointermove", 185], ["pointerup", 185], ["pointerdown", 200], ["pointerup", 200]] as const) point(type, x)
  draw()
  fire($(host, '[data-slot="list-item"]'), "click")
  expect(state.presses).toEqual([1])
})

test("Tokenizer leaves an Enter that ends a composition to the input method", () => {
  const { host, draw } = show([Tokenizer], `<ww-tokenizer aria-label="Tags" />`)
  const input = $<HTMLInputElement>(host, '[data-slot="tokenizer-input"]')
  input.value = "việt"
  fire(input, "input")
  const tokens = (init: object) => {
    fire(input, "keydown", { key: "Enter", ...init })
    draw()
    return host.querySelectorAll('[data-slot="token"]').length
  }
  expect(tokens({ isComposing: true })).toBe(0)
  expect(tokens({ keyCode: 229 })).toBe(0)
  expect(tokens({})).toBe(1)
})

test("Tokenizer draws the same text twice and removes the one that is pressed", () => {
  const { host, state, draw } = show([Tokenizer], `<ww-tokenizer [(value)]="value" name="t" aria-label="t" />`, { value: ["a", "b", "a"] })
  expect(shown('[data-slot="token"]')).toEqual(["a", "b", "a"])
  host.querySelectorAll<HTMLElement>('[data-slot="token"] button')[2].click()
  draw()
  expect(shown('[data-slot="token"]')).toEqual(["a", "b"])
  expect(state.value).toEqual(["a", "b"])
})

test("Slider commits a press only when it changed the value", () => {
  const { host, state, draw } = show([Slider], `<ww-slider [value]="[50]" (valueCommit)="commits.push($event)" aria-label="s" />`, { commits: [] as number[][] })
  const slider = $(host, '[data-slot="slider"]')
  slider.getBoundingClientRect = () => ({ left: 0, top: 0, right: 100, bottom: 10, width: 100, height: 10 }) as DOMRect
  const press = (x: number) => {
    slider.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true, clientX: x, clientY: 5 }))
    draw()
    document.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }))
    draw()
  }
  press(50)
  expect(state.commits).toEqual([])
  press(80)
  expect(state.commits).toEqual([[80]])
})

test("the AlertDialog buttons keep the id they are given", async () => {
  const { draw, destroy } = show(
    [AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogCancel, AlertDialogAction],
    `<ng-container wwAlertDialog [open]="true"><ww-alert-dialog-content><h2 wwAlertDialogTitle>Delete?</h2><button wwAlertDialogCancel id="keep">Keep</button><button wwAlertDialogAction id="delete">Delete</button></ww-alert-dialog-content></ng-container>`,
  )
  await wait(20)
  draw()
  expect(document.getElementById("keep")?.textContent?.trim()).toBe("Keep")
  expect(document.getElementById("delete")?.textContent?.trim()).toBe("Delete")
  destroy()
})
