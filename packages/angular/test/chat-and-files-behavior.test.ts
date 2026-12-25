import { describe, expect, test, vi } from "vitest"

import { CodeBlock } from "@/registry/werewolf/angular/ui/code-block"
import { Composer } from "@/registry/werewolf/angular/ui/composer"
import { EmojiPicker } from "@/registry/werewolf/angular/ui/emoji-picker"
import { FileUpload, type FileUploadItem } from "@/registry/werewolf/angular/ui/file-upload"
import { MessageActions } from "@/registry/werewolf/angular/ui/message-actions"
import { MessageBubble } from "@/registry/werewolf/angular/ui/message-bubble"
import { MessageList } from "@/registry/werewolf/angular/ui/message-list"
import { PhoneInput } from "@/registry/werewolf/angular/ui/phone-input"
import { $, change, key, show, type, wait } from "./helpers/act"

const all = <T extends HTMLElement = HTMLElement>(host: ParentNode, selector: string) => [...host.querySelectorAll<T>(selector)]
const slot = (name: string) => `[data-slot="${name}"]`
const press = (element: HTMLElement, init: MouseEventInit = {}) => element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }))

test("EmojiPicker: search, keys and a pick", () => {
  const categories = [
    { id: "smileys", label: "Smileys", emojis: [{ emoji: "😀", name: "grinning", keywords: ["happy"] }, { emoji: "😂", name: "tears of joy" }, { emoji: "🙂", name: "slight smile" }] },
    { id: "animals", label: "Animals", emojis: [{ emoji: "🐺", name: "wolf" }] },
  ]
  const { host, state, draw } = show([EmojiPicker], '<ww-emoji-picker [categories]="categories" columns="2" (emojiSelect)="picked.push($event)" />', { categories, picked: [] as string[] })
  const search = $<HTMLInputElement>(host, 'input[type="search"]')
  const find = (text: string) => (type(search, text), draw())
  const at = (index: number) => $(host, `[data-index="${index}"]`)
  find("hap")
  expect(all(host, slot("emoji-picker-item")).map((item) => item.textContent)).toEqual(["😀"])
  expect($(host, slot("emoji-picker-nav"))).toBeNull()
  key(search, "Enter")
  expect(state.picked).toEqual(["😀"])
  find("zzz")
  expect($(host, slot("emoji-picker-empty")).textContent).toBe("No emoji found")
  find("")
  key(search, "ArrowDown")
  expect(document.activeElement).toBe(at(0))
  key(at(0), "ArrowDown")
  expect(document.activeElement).toBe(at(2))
  key(at(2), "ArrowDown")
  expect(document.activeElement).toBe(at(3))
  key(at(3), "ArrowUp")
  draw()
  expect(document.activeElement).toBe(at(2))
  expect(at(2).tabIndex).toBe(0)
  expect($(host, slot("emoji-picker-preview")).textContent).toContain("slight smile")
  at(1).click()
  expect(state.picked.at(-1)).toBe("😂")
})

test("MessageActions: a control for each listener, one tab stop, arrow keys, the pin and a quick reaction", async () => {
  const { host, state, draw } = show([MessageActions], '<ww-message-actions (react)="reacted.push($event)" (reply)="reacted.push(\'reply\')" [(pinned)]="pinned"><button id="more">More</button></ww-message-actions>', { reacted: [] as string[], pinned: false })
  const buttons = () => all<HTMLButtonElement>(host, "button")
  expect(buttons().map((button) => button.getAttribute("aria-label") ?? button.id)).toEqual(["React", "Reply", "Pin", "more"])
  expect(buttons().map((button) => button.tabIndex)).toEqual([0, -1, -1, -1])
  buttons()[0].focus()
  key(buttons()[0], "ArrowLeft")
  expect(document.activeElement).toBe(buttons()[3])
  key(buttons()[3], "ArrowLeft")
  expect(buttons()[2].tabIndex).toBe(0)
  buttons()[2].click()
  draw()
  expect(state.pinned).toBe(true)
  expect(buttons()[2].getAttribute("aria-pressed")).toBe("true")
  buttons()[1].click()
  expect(state.reacted).toEqual(["reply"])
  buttons()[0].click()
  draw()
  $(document, slot("message-actions-reaction")).click()
  expect(state.reacted.at(-1)).toBe("👍")
  draw()
  await wait(20)
  expect($(document, slot("message-actions-popover"))).toBeNull()
})

describe("MessageBubble", () => {
  test("a touch tap shows the toolbar and a tap outside hides it", () => {
    const { host, draw } = show([MessageBubble], "<ww-message-bubble><ng-template #toolbar>T</ng-template>Hi</ww-message-bubble>")
    const root = $(host, slot("message-bubble"))
    $(host, slot("message-bubble-content")).dispatchEvent(Object.assign(new MouseEvent("pointerup", { bubbles: true }), { pointerType: "touch" }))
    draw()
    expect(root.dataset["active"]).toBe("true")
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
    draw()
    expect(root.dataset["active"]).toBeUndefined()
  })

  test("Retry and the reaction buttons show only when something listens", () => {
    const template = (listeners: string) => `<ww-message-bubble status="failed" [reactions]="reactions" ${listeners}>Hi</ww-message-bubble>`
    const reactions = [{ emoji: "👍", count: 2, reacted: true }]
    expect(all(show([MessageBubble], template(""), { reactions }).host, "button")).toHaveLength(0)
    const { host, state } = show([MessageBubble], template('(retry)="heard.push(\'retry\')" (reactionToggle)="heard.push($event)"'), { reactions, heard: [] as string[] })
    all(host, "button").forEach((button) => button.click())
    expect(state.heard).toEqual(["👍", "retry"])
  })
})

describe("MessageList", () => {
  const imports = [MessageBubble, MessageList]
  const chat = '<ww-message-list label="Chat" [(selectionMode)]="mode" [(selected)]="picked">@for (value of values; track value) {<ww-message-bubble [value]="value"><ng-template #toolbar>T</ng-template>{{ value }}</ww-message-bubble>}</ww-message-list>'

  test("a press picks a message, Shift picks a range, Escape leaves selection mode", () => {
    const { host, state, draw } = show(imports, chat, { mode: true, picked: [] as string[], values: ["a", "b", "c", "d"] })
    const bubbles = all(host, slot("message-bubble-content"))
    expect($(host, slot("message-bubble-toolbar"))).toBeNull()
    press(bubbles[0])
    draw()
    expect(state.picked).toEqual(["a"])
    press(bubbles[2], { shiftKey: true })
    draw()
    expect(state.picked).toEqual(["a", "b", "c"])
    expect($(host, slot("message-list-selection-status")).textContent).toBe("3 selected")
    // The checkbox counts once, not once for itself and once for its row.
    const box = all(host, slot("checkbox"))[1]
    expect(box.getAttribute("aria-describedby")).toBe(bubbles[1].id)
    press(box)
    draw()
    expect(state.picked).toEqual(["a", "c"])
    expect(all(host, slot("checkbox")).map((item) => item.dataset["state"])).toEqual(["checked", "unchecked", "checked", "unchecked"])
    key($(host, slot("message-list-viewport")), "Escape")
    draw()
    expect([state.mode, state.picked]).toEqual([false, ["a", "c"]])
    expect($(host, slot("message-bubble-select"))).toBeNull()
  })

  test("a message added after the first render arrives, the first ones do not", async () => {
    const { host, fixture } = show(imports, chat, { mode: false, picked: [] as string[], values: ["a", "b"] })
    await wait(0)
    const initial = () => all(host, slot("message-bubble")).map((bubble) => bubble.dataset["initial"])
    expect(initial()).toEqual(["true", "true"])
    change(fixture, { values: ["a", "b", "c"] })
    await wait(0)
    expect(initial()).toEqual(["true", "true", undefined])
  })
})

describe("Composer", () => {
  const field = (host: HTMLElement) => $<HTMLTextAreaElement>(host, "textarea")

  test("Enter sends once and clears, and typing starts and stops", () => {
    vi.useFakeTimers()
    try {
      const { host, state, draw } = show([Composer], '<ww-composer label="Message" typingTimeout="1000" (typingChange)="typing.push($event)" (submit)="sent.push($event)" />', { typing: [] as boolean[], sent: [] as string[] })
      type(field(host), "Hello")
      expect(state.typing).toEqual([true])
      vi.advanceTimersByTime(1000)
      expect(state.typing).toEqual([true, false])
      type(field(host), "Hello again")
      key(field(host), "Enter")
      draw()
      expect(state.sent).toEqual(["Hello again"])
      expect(state.typing.at(-1)).toBe(false)
      expect(field(host).value).toBe("")
      key(field(host), "Enter")
      expect(state.sent).toHaveLength(1)
    } finally {
      vi.useRealTimers()
    }
  })

  test("the value, the send button, and the reply bar's cancel", () => {
    const { host, state, draw } = show([Composer], '<ww-composer label="Message" [(value)]="text" (submit)="sent.push($event)" [replyTo]="reply" (cancelReply)="sent.push(\'cancel\')" />', { text: "Draft", sent: [] as string[], reply: { author: "Linh", text: "Lunch?" } })
    const send = $<HTMLButtonElement>(host, 'button[type="submit"]')
    expect(send.getAttribute("aria-disabled")).toBeNull()
    expect(field(host).getAttribute("aria-describedby")).toBe($(host, `${slot("composer-reply")} span[id]`).id)
    send.click()
    draw()
    expect([state.sent, state.text]).toEqual([["Draft"], ""])
    expect(document.activeElement).toBe(field(host))
    type(field(host), "  ")
    draw()
    expect(state.text).toBe("  ")
    expect(send.getAttribute("aria-disabled")).toBe("true")
    $(host, '[aria-label="Cancel reply"]').click()
    expect(state.sent).toEqual(["Draft", "cancel"])
  })

  test("the stop button stops and never sends", () => {
    const { host, state } = show([Composer], '<ww-composer label="Message" value="Hi" pending (stop)="heard.push(\'stop\')" (submit)="heard.push($event)" />', { heard: [] as string[] })
    const button = $<HTMLButtonElement>(host, '[aria-label="Stop"]')
    expect(button.type).toBe("button")
    button.click()
    expect(state.heard).toEqual(["stop"])
  })

  test("attachments and the reply open and close with what the app gives, and typing stops when it goes", () => {
    const { host, state, fixture, destroy } = show([Composer], '<ww-composer label="Message" [replyTo]="reply" (typingChange)="typing.push($event)">@if (files) {<ng-template #attachments><b>brief.pdf</b></ng-template>}</ww-composer>', { files: false, typing: [] as boolean[], reply: undefined as { author: string; text: string } | undefined })
    expect($(host, slot("composer-attachments"))).toBeNull()
    change(fixture, { files: true, reply: { author: "Linh", text: "Lunch?" } })
    expect($(host, slot("composer-attachments")).textContent).toBe("brief.pdf")
    expect($(host, slot("composer-reply-text")).textContent).toBe("Lunch?")
    change(fixture, { files: false, reply: undefined })
    fixture.detectChanges()
    expect($(host, slot("composer-attachments"))).toBeNull()
    type(field(host), "Hi")
    destroy()
    expect(state.typing).toEqual([true, false])
  })
})

test("CodeBlock: the header names the region, wrap toggles, and a copy says so", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.assign(navigator, { clipboard: { writeText } })
  const { host, state, draw } = show([CodeBlock], '<ww-code-block code="x" filename="a.ts" showWrapButton [(wrap)]="wrap" (copied)="copies.push($event)" />', { wrap: false, copies: [] as string[] })
  expect($(host, slot("code-block-content")).getAttribute("aria-labelledby")).toBe($(host, `${slot("code-block-header")} > span`).id)
  $(host, slot("code-block-wrap")).click()
  draw()
  expect(state.wrap).toBe(true)
  expect($(host, slot("code-block")).dataset["wrap"]).toBe("true")
  $(host, slot("code-block-copy")).click()
  await wait(0)
  draw()
  expect(writeText).toHaveBeenCalledWith("x")
  expect(state.copies).toEqual(["x"])
  expect($(host, slot("code-block-status")).textContent).toBe("Copied")
  expect($(host, slot("code-block-copy")).getAttribute("aria-label")).toBe("Copied")
})

test("FileUpload: accepted, turned down, too many, removed", () => {
  const { host, state, draw } = show([FileUpload], '<ww-file-upload multiple accept=".pdf" maxSize="1000" maxFiles="2" [(value)]="files" (filesAdd)="added.push($event)" (remove)="removed.push($event)" />', { files: [] as FileUploadItem[], added: [] as FileUploadItem[][], removed: [] as FileUploadItem[] })
  const input = $<HTMLInputElement>(host, 'input[type="file"]')
  Object.defineProperty(input, "files", { value: [new File(["a"], "a.pdf", { type: "application/pdf" }), new File(["b"], "b.png", { type: "image/png" }), new File(["c"], "c.pdf")], configurable: true })
  input.dispatchEvent(new Event("change", { bubbles: true }))
  draw()
  expect(state.added).toMatchObject([[{ name: "a.pdf" }]])
  expect(all(host, slot("file-upload-item")).map((item) => item.dataset["status"])).toEqual(["idle", "error"])
  expect($(host, slot("file-upload-error")).textContent).toBe("You can add up to 2 files")
  expect($(host, slot("file-upload-status")).textContent).toBe("b.png, Not an accepted file type")
  all(host, slot("file-upload-remove"))[1].click()
  draw()
  draw()
  expect(state.removed).toMatchObject([{ name: "b.png" }])
  expect(state.files).toHaveLength(1)
  expect(all(host, slot("file-upload-item"))).toHaveLength(1)
  expect($(host, slot("file-upload-error"))).toBeNull()
  expect(document.activeElement).toBe(input)
})

test("PhoneInput: search picks a country, and a form gets the number with the dial code", async () => {
  const { host, state, draw } = show([PhoneInput], '<ww-phone-input name="phone" [countries]="countries" [(country)]="country" [(value)]="number" />', { countries: ["VN", "SG", "TH", "JP"], country: "VN", number: "" })
  const settle = async () => (draw(), await wait(20), draw())
  const field = $<HTMLInputElement>(host, slot("phone-input-input"))
  type(field, "81 234 567")
  draw()
  expect($<HTMLInputElement>(host, "input[type=hidden]").value).toBe("+8481234567")
  $(host, slot("phone-input-country")).click()
  await settle()
  const search = $<HTMLInputElement>(document, slot("phone-input-search-input"))
  expect(document.activeElement).toBe(search)
  type(search, "+6")
  draw()
  const codes = () => all(document, slot("phone-input-option")).map((option) => option.id.split("_").at(-1))
  expect(codes()).toEqual(["SG", "TH"])
  key(search, "ArrowDown")
  draw()
  expect(search.getAttribute("aria-activedescendant")).toMatch(/_TH$/)
  key(search, "Enter")
  await settle()
  expect(state.country).toBe("TH")
  expect($(host, slot("phone-input-dial-code")).textContent).toBe("+66")
  expect(document.activeElement).toBe(field)
  expect($(document, slot("phone-input-content"))).toBeNull()
  // Escape closes the list and gives focus back to the button.
  $(host, slot("phone-input-country")).click()
  await settle()
  key($(document, slot("phone-input-search-input")), "Escape")
  await settle()
  expect($(document, slot("phone-input-content"))).toBeNull()
  expect(document.activeElement).toBe($(host, slot("phone-input-country")))
})
