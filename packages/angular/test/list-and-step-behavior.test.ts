import { describe, expect, test, vi } from "vitest"

import { AttachmentPreview } from "@/registry/werewolf/angular/ui/attachment-preview"
import { Badge } from "@/registry/werewolf/angular/ui/badge"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { Checklist } from "@/registry/werewolf/angular/ui/checklist"
import { ConversationList, ConversationListItem } from "@/registry/werewolf/angular/ui/conversation-list"
import { Stepper } from "@/registry/werewolf/angular/ui/stepper"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowSelect, TableSelectAll, TableSelection, TableSelectionBar } from "@/registry/werewolf/angular/ui/table"
import { ToolCall } from "@/registry/werewolf/angular/ui/tool-call"
import { $, change, show, wait } from "./helpers/act"

const all = (host: ParentNode, selector: string) => [...host.querySelectorAll<HTMLElement>(selector)]
const slot = (name: string) => `[data-slot="${name}"]`

test("AttachmentPreview: the remove button shows only when something listens, named with the file", () => {
  const plain = show([AttachmentPreview], '<ww-attachment-preview name="a.pdf" />')
  expect($(plain.host, "button")).toBeNull()
  const removed = vi.fn()
  const { host } = show([AttachmentPreview], '<ww-attachment-preview name="a.pdf" error="Too large" (remove)="removed()" />', { removed })
  const button = $(host, "button")
  expect(button.getAttribute("aria-label")).toBe("Remove a.pdf")
  button.click()
  expect(removed).toHaveBeenCalledTimes(1)
})

test("a plain attribute on a Badge or a Button stays when the component sets none of its own", () => {
  const { host } = show([Badge, Button], '<span wwBadge aria-hidden="true" role="status">3</span><button wwButton aria-disabled="true">Save</button>')
  expect([$(host, slot("badge")).getAttribute("aria-hidden"), $(host, slot("badge")).getAttribute("role")]).toEqual(["true", "status"])
  expect($(host, slot("button")).getAttribute("aria-disabled")).toBe("true")
})

describe("Checklist", () => {
  const items = [{ id: "profile", label: "Add a photo" }, { id: "invite", label: "Invite your team" }, { id: "billing", label: "Set up billing" }]

  test("a title template, and a read-only mark that follows the value", () => {
    const { host, fixture } = show([Checklist], '<ww-checklist [items]="items" [value]="done" readonly><ng-template #title><b>Setup</b></ng-template></ww-checklist>', { items, done: [] as string[] })
    expect($(host, slot("checklist-title")).innerHTML).toContain("<b>Setup</b>")
    const marks = () => all($(host, slot("checklist-control")), slot("mark"))
    expect(marks()).toHaveLength(1)
    change(fixture, { done: ["profile"] })
    expect(marks()).toHaveLength(2)
    expect($(marks()[0], "svg").getAttribute("class")).toContain("circle-dashed")
    expect(marks()[1].hasAttribute("data-current")).toBe(true)
    expect($(marks()[1], "svg").getAttribute("class")).toContain("circle-check-filled")
  })

  test("ticking a task gives the value in item order", () => {
    const { host, state, draw } = show([Checklist], '<ww-checklist title="Setup" [items]="items" [(value)]="done" />', { items, done: ["invite"] })
    all(host, '[role="checkbox"]')[0].click()
    draw()
    expect(state.done).toEqual(["profile", "invite"])
    expect($(host, slot("checklist-item")).getAttribute("data-completed")).toBe("true")
    expect(host.textContent).toContain("2 of 3 done")
  })
})

test("ConversationList: a row is a list item in a list and a plain button outside one", () => {
  const { host } = show([ConversationList, ConversationListItem], '<ww-conversation-list label="Chats"><ww-conversation-list-item title="Linh" /></ww-conversation-list><section><ww-conversation-list-item title="Alone" /></section>')
  expect($(host, `li > ${slot("conversation-list-item")}`).textContent).toContain("Linh")
  expect($(host, `section ${slot("conversation-list-item")}`).tagName).toBe("BUTTON")
  expect($(host, "section li")).toBeNull()
})

test("ToolCall: the header opens and closes the details, and the status mark changes in place", () => {
  const { host, state, fixture, draw } = show([ToolCall], '<ww-tool-call title="Search" input="q" [status]="status" [(open)]="open" />', { status: "running" as "running" | "success", open: false })
  const header = $(host, slot("tool-call-header"))
  expect($(host, slot("tool-call-content"))).toBeNull()
  header.click()
  draw()
  expect(state.open).toBe(true)
  expect($(host, slot("tool-call-content")).dataset["state"]).toBe("open")
  expect(header.getAttribute("aria-expanded")).toBe("true")
  change(fixture, { status: "success" })
  const marks = all(host, `${slot("tool-call-status")} ${slot("mark")}`)
  expect(marks).toHaveLength(2)
  expect(marks[1].hasAttribute("data-current")).toBe(true)
  header.click()
  draw()
  expect(state.open).toBe(false)
})

describe("Stepper", () => {
  const steps = [{ id: "cart", label: "Cart" }, { id: "address", label: "Address" }, { id: "pay", label: "Pay" }]

  test("a completed step takes the user back with (stepSelect)", () => {
    const picked: number[] = []
    const { host } = show([Stepper], '<ww-stepper [steps]="steps" [current]="2" (stepSelect)="picked.push($event)" />', { steps, picked })
    expect(all(host, "button")).toHaveLength(2)
    all(host, "button")[1].click()
    expect(picked).toEqual([1])
  })

  test("a completed step with nothing listening throws, like React", () => {
    expect(() => show([Stepper], '<ww-stepper [steps]="steps" [current]="1" />', { steps })).toThrow(TypeError)
  })
})

describe("Table", () => {
  const imports = [Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowSelect, TableSelectAll, TableSelection, TableSelectionBar]

  test("a sortable header calls (sort), and a plain one has no button", () => {
    const sorted = vi.fn()
    const { host } = show(imports, '<ww-table aria-label="t"><thead wwTableHeader><tr wwTableRow><th wwTableHead sortDirection="ascending" (sort)="sorted()">Name</th><th wwTableHead>Role</th></tr></thead></ww-table>', { sorted })
    expect(all(host, "button")).toHaveLength(1)
    $(host, "button").click()
    expect(sorted).toHaveBeenCalledTimes(1)
    expect($(host, "th").getAttribute("aria-sort")).toBe("ascending")
  })

  test("select all, clear, and focus moves with them", async () => {
    const people = ["a", "b", "c"].map((id) => ({ id, name: id.toUpperCase() }))
    const { host, state, draw } = show(
      imports,
      `<div wwTableSelection [(value)]="picked"><ww-table-selection-bar />
        <ww-table aria-label="People"><thead wwTableHeader><tr wwTableRow><th wwTableHead><ww-table-select-all /></th></tr></thead>
          <tbody wwTableBody>@for (person of people; track person.id) {<tr wwTableRow [selected]="picked.includes(person.id)"><td wwTableCell><ww-table-row-select [value]="person.id" [label]="person.name" /></td></tr>}</tbody></ww-table></div>`,
      { people, picked: [] as string[] },
    )
    const settle = async () => (draw(), await wait(20), draw())
    const press = async (label: string) => (all(host, `${slot("table-selection-bar")} button`).find((button) => button.textContent!.includes(label))!.click(), settle())
    await settle()
    expect($(host, slot("table-selection-bar"))).toBeNull()
    all(host, slot("table-row-select"))[1].click()
    await settle()
    expect(state.picked).toEqual(["b"])
    expect($(host, slot("table-select-all")).dataset["state"]).toBe("indeterminate")
    expect($(host, `${slot("table-selection")} > p[role="status"]`).textContent).toBe("1 of 3 rows selected")
    await press("Select all")
    expect(state.picked).toEqual(["b", "a", "c"])
    expect(document.activeElement?.textContent?.trim()).toBe("Clear selection")
    await press("Clear selection")
    expect(state.picked).toEqual([])
    expect(document.activeElement?.getAttribute("data-slot")).toBe("table-select-all")
    $(host, slot("table-select-all")).click()
    await settle()
    expect(state.picked).toEqual(["a", "b", "c"])
    $(host, slot("table-select-all")).click()
    await settle()
    expect(state.picked).toEqual([])
  })
})
