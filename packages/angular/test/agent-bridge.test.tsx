import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { Directive } from "@angular/core"
import type { ComponentFixture } from "@angular/core/testing"
import { afterEach, describe, expect, test } from "vitest"

import * as RB from "@/registry/werewolf/lib/agent-bridge"
import type { AgentBridgeApi, AgentRequest, AgentSnapshotEntry } from "@/registry/werewolf/lib/agent-core"
import { AgentBridge, currentAgentRequest, useAgentBridge } from "@/registry/werewolf/angular/lib/agent-bridge"
import { Input } from "@/registry/werewolf/angular/ui/input"
import { toast } from "@/registry/werewolf/angular/ui/toast"
import * as R from "../../svelte/test/helpers/react-parts"
import { angularOf } from "./helpers/from-react"
import { mount, ng, type Source } from "./helpers/parity"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

const bridge = () => (window as Window & { __werewolfAgentBridge?: AgentBridgeApi }).__werewolfAgentBridge

afterEach(() => {
  document.body.innerHTML = ""
})

type BridgeProps = { allow?: (request: AgentRequest) => boolean; onRequest?: (request: AgentRequest) => void; expose?: boolean }

/** Shows a page inside the Angular AgentBridge. A React element is shown as the docs would print it for Angular. */
async function mountPage(page: React.ReactElement | Source, { allow, onRequest, expose = true }: BridgeProps = {}) {
  const { imports, template, fields } = React.isValidElement(page) ? await angularOf(page) : page
  fixture = mount(
    ng([AgentBridge, ...imports], `<ng-container wwAgentBridge [allow]="allow" (request)="onRequest($event.request)" [expose]="expose">${template}</ng-container>`, {
      ...fields,
      allow,
      expose,
      onRequest: onRequest ?? (() => {}),
    }),
  )
  await settle()
  return fixture
}
let fixture: ComponentFixture<unknown>
const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve))
  fixture.detectChanges()
}

/** What React's AgentBridge lists for the tree, read once it has rendered. */
async function reactSnapshot(node: React.ReactNode): Promise<AgentSnapshotEntry[]> {
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  await act(async () => root.render(<RB.AgentBridge>{node}</RB.AgentBridge>))
  const entries = bridge()!.snapshot()
  await act(async () => root.unmount())
  host.remove()
  return entries
}

async function angularSnapshot(page: React.ReactElement): Promise<AgentSnapshotEntry[]> {
  const mounted = await mountPage(page)
  const entries = bridge()!.snapshot()
  mounted.destroy()
  return entries
}

async function expectSameSnapshot(react: React.ReactElement) {
  const a = await reactSnapshot(react)
  document.body.innerHTML = ""
  const b = await angularSnapshot(react)
  expect(b).toEqual(a)
  expect(b.length).toBeGreaterThan(0)
}

const recorder = () => {
  const seen: Record<string, unknown[]> = {}
  const on = new Proxy({} as Record<string, (value: unknown) => void>, { get: (_, name: string) => (value: unknown) => (seen[name] ??= []).push(value) })
  return { seen, on }
}

describe("Angular AgentBridge", () => {
  test("without a bridge nothing is published", async () => {
    const mounted = mount(ng([Input], `<ww-input aria-label="Email" />`))
    expect(bridge()).toBeUndefined()
    mounted.destroy()
  })

  test("fields, toggles and choices list the same entries as in React", async () => {
    await expectSameSnapshot(
      <form>
        <label htmlFor="email">Email</label>
        <R.Input id="email" defaultValue="a@b.co" />
        <R.Input aria-label="Password" type="password" />
        <div data-agent-sensitive>
          <R.Input aria-label="Secret note" />
        </div>
        <R.Textarea aria-label="Message" defaultValue="Hello" />
        <R.Composer label="Reply" />
        <R.PhoneInput aria-label="Phone" />
        <R.Switch aria-label="Email alerts" defaultChecked />
        <R.Checkbox aria-label="Accept terms" disabled />
        <R.Toggle aria-label="Bold">B</R.Toggle>
        <R.RadioGroup aria-label="Plan" defaultValue="free">
          <R.RadioGroupItem value="free" aria-label="Free" />
          <R.RadioGroupItem value="pro" aria-label="Pro" />
          <R.RadioGroupItem value="team" aria-label="Team" disabled />
        </R.RadioGroup>
        <R.Tabs defaultValue="general">
          <R.TabsList aria-label="Settings">
            <R.TabsTrigger value="general">General</R.TabsTrigger>
            <R.TabsTrigger value="billing">Billing</R.TabsTrigger>
          </R.TabsList>
          <R.TabsContent value="general">General settings</R.TabsContent>
        </R.Tabs>
        <R.ToggleGroup type="multiple" aria-label="Format" defaultValue={["bold"]}>
          <R.ToggleGroupItem value="bold" aria-label="Bold text">B</R.ToggleGroupItem>
          <R.ToggleGroupItem value="italic" aria-label="Italic text">I</R.ToggleGroupItem>
        </R.ToggleGroup>
        <R.Button type="submit">Save</R.Button>
        <R.Link href="/help">Help</R.Link>
      </form>,
    )
  })

  test("an open Dialog, AlertDialog and Sheet list their own kind, as in React", async () => {
    await expectSameSnapshot(
      <R.Dialog defaultOpen>
        <R.DialogContent>
          <R.DialogTitle>Rename file</R.DialogTitle>
          <R.DialogDescription>Pick a new name.</R.DialogDescription>
          <R.Input aria-label="Name" />
        </R.DialogContent>
      </R.Dialog>,
    )
    await expectSameSnapshot(
      <R.AlertDialog defaultOpen>
        <R.AlertDialogContent>
          <R.AlertDialogTitle>Delete file?</R.AlertDialogTitle>
          <R.AlertDialogDescription>This cannot be undone.</R.AlertDialogDescription>
          <R.AlertDialogCancel>Cancel</R.AlertDialogCancel>
          <R.AlertDialogAction variant="destructive">Delete</R.AlertDialogAction>
        </R.AlertDialogContent>
      </R.AlertDialog>,
    )
    await expectSameSnapshot(
      <R.Sheet defaultOpen>
        <R.SheetContent>
          <R.SheetTitle>Filters</R.SheetTitle>
          <R.Switch aria-label="Only open" />
        </R.SheetContent>
      </R.Sheet>,
    )
  })

  test("an open Dialog, AlertDialog and Sheet list their own kind, as in React", async () => {
    await expectSameSnapshot(
      <R.Dialog defaultOpen>
        <R.DialogContent>
          <R.DialogTitle>Rename file</R.DialogTitle>
          <R.DialogDescription>Pick a new name.</R.DialogDescription>
          <R.Input aria-label="Name" />
        </R.DialogContent>
      </R.Dialog>,
    )
    await expectSameSnapshot(
      <R.AlertDialog defaultOpen>
        <R.AlertDialogContent>
          <R.AlertDialogTitle>Delete file?</R.AlertDialogTitle>
          <R.AlertDialogDescription>This cannot be undone.</R.AlertDialogDescription>
          <R.AlertDialogCancel>Cancel</R.AlertDialogCancel>
          <R.AlertDialogAction variant="destructive">Delete</R.AlertDialogAction>
        </R.AlertDialogContent>
      </R.AlertDialog>,
    )
    await expectSameSnapshot(
      <R.Sheet defaultOpen>
        <R.SheetContent>
          <R.SheetTitle>Filters</R.SheetTitle>
          <R.Switch aria-label="Only open" />
        </R.SheetContent>
      </R.Sheet>,
    )
  })

  test("invoke runs through the component's own change and reports the new state", async () => {
    const emails: [string, string | undefined][] = []
    const requests: AgentRequest[] = []
    const checked: unknown[] = []
    const mounted = await mountPage(
      <>
        <R.Input aria-label="Email" onValueChange={(value: string) => emails.push([value, currentAgentRequest()?.source])} />
        <R.Switch aria-label="Email alerts" onCheckedChange={(value: boolean) => checked.push(value)} />
        <R.RadioGroup aria-label="Plan" defaultValue="free">
          <R.RadioGroupItem value="free" aria-label="Free" />
          <R.RadioGroupItem value="pro" aria-label="Pro" />
        </R.RadioGroup>
        <R.ToggleGroup type="single" aria-label="Align" defaultValue="left">
          <R.ToggleGroupItem value="left" aria-label="Left">L</R.ToggleGroupItem>
          <R.ToggleGroupItem value="right" aria-label="Right">R</R.ToggleGroupItem>
        </R.ToggleGroup>
        <R.Toggle aria-label="Bold">B</R.Toggle>
      </>,
      { allow: () => true, onRequest: (request) => requests.push(request) },
    )
    const api = bridge()!
    expect(await api.invoke("Email", "setValue", { value: "a@b.co" })).toMatchObject({ ok: true, entry: { state: { value: "a@b.co" } } })
    expect(emails).toEqual([["a@b.co", "agent"]])
    expect(await api.invoke("Email alerts", "toggle")).toMatchObject({ ok: true, entry: { state: { checked: true } } })
    expect(checked).toEqual([true])
    expect(await api.invoke("Plan", "select", { value: "pro" })).toMatchObject({ ok: true, entry: { state: { value: "pro" } } })
    expect(await api.invoke("Align", "select", { value: "right" })).toMatchObject({ ok: true, entry: { state: { value: "right" } } })
    expect(await api.invoke("Bold", "setPressed", { value: true })).toMatchObject({ ok: true, entry: { state: { pressed: true } } })
    expect(requests.map((request) => request.name)).toEqual(["Email", "Email alerts", "Plan", "Align", "Bold"])
    mounted.destroy()
    expect(bridge()).toBeUndefined()
  })

  test("without allow the bridge is read-only, and expose false keeps it off window", async () => {
    const mounted = await mountPage(<R.Input aria-label="Email" />)
    expect(await bridge()!.invoke("Email", "setValue", { value: "x" })).toMatchObject({ ok: false, reason: "read-only" })
    mounted.destroy()
    let api: AgentBridgeApi | null = null
    class Assistant {
      constructor() {
        api = useAgentBridge()
      }
    }
    Directive({ selector: "[assistant]" })(Assistant)
    const hidden = await mountPage(ng([Input, Assistant], `<span assistant></span><ww-input aria-label="Email" />`), { expose: false })
    expect(bridge()).toBeUndefined()
    expect(api!.snapshot().map((entry: AgentSnapshotEntry) => entry.name)).toEqual(["Email"])
    hidden.destroy()
  })

  test("a Dialog closes through Escape, so its own change decides", async () => {
    const { seen, on } = recorder()
    const mounted = await mountPage(
      <R.Dialog defaultOpen onOpenChange={on.open}>
        <R.DialogContent>
          <R.DialogTitle>Rename file</R.DialogTitle>
        </R.DialogContent>
      </R.Dialog>,
      { allow: () => true },
    )
    expect(bridge()!.snapshot()[0]).toMatchObject({ name: "Rename file", kind: "dialog", actions: ["close"] })
    expect(await bridge()!.invoke("Rename file", "close")).toMatchObject({ ok: true })
    expect(seen.open).toEqual([false])
    mounted.destroy()
  })
})

describe("Angular AgentBridge values", () => {
  const day = new Date(2030, 2, 12)
  test("numbers, lists, sliders, comboboxes, dates and selects list the same entries as in React", async () => {
    await expectSameSnapshot(
      <form>
        <R.NumberInput aria-label="Seats" defaultValue={4} min={1} max={10} />
        <R.NumberInput aria-label="Budget" readOnly defaultValue={20} />
        <R.Counter aria-label="Guests" defaultValue={2} min={1} max={8} />
        <R.Tokenizer aria-label="Tags" defaultValue={["design"]} max={3} />
        <R.Slider aria-label="Volume" defaultValue={[60]} step={5} />
        <R.Slider aria-label="Price" defaultValue={[20, 80]} minStepsBetweenThumbs={2} />
        <label htmlFor="fruit">Fruit</label>
        <R.Combobox id="fruit" placeholder="Pick a fruit" emptyText="No fruit" defaultValue="pear">
          <R.ComboboxItem value="apricot">Apricot</R.ComboboxItem>
          <R.ComboboxItem value="pear">Pear</R.ComboboxItem>
          <R.ComboboxItem value="plum" disabled>Plum</R.ComboboxItem>
        </R.Combobox>
        <R.DatePicker aria-label="Start" defaultValue={day} />
        <R.DatePicker aria-label="Trip" mode="range" placeholder="Pick dates" />
        <R.Select defaultValue="editor" required>
          <R.SelectTrigger aria-label="Role">
            <R.SelectValue placeholder="Choose a role" />
          </R.SelectTrigger>
          <R.SelectContent>
            <R.SelectItem value="viewer">Viewer</R.SelectItem>
            <R.SelectItem value="editor">Editor</R.SelectItem>
            <R.SelectItem value="owner" disabled>Owner</R.SelectItem>
          </R.SelectContent>
        </R.Select>
      </form>,
    )
  })

  test("actions change the value through each component's own change", async () => {
    const { seen, on } = recorder()
    const mounted = await mountPage(
      <>
        <R.NumberInput aria-label="Seats" defaultValue={4} min={1} max={10} onValueChange={on.seats} />
        <R.Counter aria-label="Guests" defaultValue={2} min={1} max={8} onValueChange={on.guests} />
        <R.Tokenizer aria-label="Tags" defaultValue={["design"]} max={3} onValueChange={on.tags} />
        <R.Slider aria-label="Volume" defaultValue={[60]} step={5} onValueChange={on.volume} onValueCommit={on.volumeCommit} />
        <R.Combobox aria-label="Fruit" emptyText="No fruit" onValueChange={on.fruit}>
          <R.ComboboxItem value="apricot">Apricot</R.ComboboxItem>
          <R.ComboboxItem value="pear">Pear</R.ComboboxItem>
        </R.Combobox>
        <R.DatePicker aria-label="Start" minDate={new Date(2030, 2, 10)} onValueChange={on.start} />
        <R.Select onValueChange={on.role}>
          <R.SelectTrigger aria-label="Role"><R.SelectValue placeholder="Choose a role" /></R.SelectTrigger>
          <R.SelectContent>
            <R.SelectItem value="viewer">Viewer</R.SelectItem>
            <R.SelectItem value="editor">Editor</R.SelectItem>
          </R.SelectContent>
        </R.Select>
      </>,
      { allow: () => true },
    )
    const api = bridge()!
    expect(await api.invoke("Seats", "setValue", { value: 12 })).toMatchObject({ ok: true, entry: { state: { value: 10 } } })
    expect(await api.invoke("Seats", "stepDown")).toMatchObject({ ok: true, entry: { state: { value: 9 } } })
    expect(await api.invoke("Guests", "stepUp")).toMatchObject({ ok: true, entry: { state: { value: 3 } } })
    expect(await api.invoke("Tags", "add", { value: "code" })).toMatchObject({ ok: true, entry: { state: { value: ["design", "code"] } } })
    expect(await api.invoke("Volume", "setValue", { value: 73 })).toMatchObject({ ok: true, entry: { state: { value: [75] } } })
    expect(await api.invoke("Fruit", "select", { value: "pear" })).toMatchObject({ ok: true, entry: { state: { value: "pear" } } })
    expect(await api.invoke("Start", "setValue", { value: "2030-03-09" })).toMatchObject({ ok: false, reason: "failed" })
    expect(await api.invoke("Start", "setValue", { value: "2030-03-12" })).toMatchObject({ ok: true, entry: { state: { value: "2030-03-12" } } })
    expect(await api.invoke("Role", "select", { value: "editor" })).toMatchObject({ ok: true, entry: { state: { value: "editor" } } })
    expect(seen).toEqual({
      seats: [10, 9],
      guests: [3],
      tags: [["design", "code"]],
      volume: [[75]],
      volumeCommit: [[75]],
      fruit: ["pear"],
      start: [day],
      role: ["editor"],
    })
    mounted.destroy()
  })
})

describe("Angular AgentBridge sections, lists and menus", () => {
  test("sections, ratings, times, lists, trees, commands and menus list the same entries as in React", async () => {
    await expectSameSnapshot(
      <div>
        <R.Accordion aria-label="FAQ" defaultValue="billing">
          <R.AccordionItem value="billing">
            <R.AccordionTrigger>Billing</R.AccordionTrigger>
            <R.AccordionContent>Invoices</R.AccordionContent>
          </R.AccordionItem>
          <R.AccordionItem value="security" disabled>
            <R.AccordionTrigger>Security</R.AccordionTrigger>
            <R.AccordionContent>Two-step sign-in</R.AccordionContent>
          </R.AccordionItem>
        </R.Accordion>
        <R.Collapsible>
          <R.CollapsibleTrigger>Details</R.CollapsibleTrigger>
          <R.CollapsibleContent>More</R.CollapsibleContent>
        </R.Collapsible>
        <R.Rating aria-label="Your rating" defaultValue={2} />
        <R.Rating value={4} readOnly />
        <R.TimePicker aria-label="Start time" minuteStep={15} defaultValue="09:30" />
        <R.SortableList label="Widgets">
          <R.SortableListItem value="sales" label="Sales" />
          <R.SortableListItem value="goals" label="Goals" disabled />
        </R.SortableList>
        <R.Tree aria-label="Files" defaultExpanded={["src"]} defaultValue={["app"]}>
          <R.TreeItem value="src" label="src">
            <R.TreeItem value="app" label="app.tsx" />
            <R.TreeItem value="lib" label="lib.ts" disabled />
          </R.TreeItem>
          <R.TreeItem value="readme" label="README.md" />
        </R.Tree>
        <R.Command label="Find an action">
          <R.CommandGroup heading="Workspace">
            <R.CommandItem value="create">Create project</R.CommandItem>
            <R.CommandItem value="remove" disabled>Remove project</R.CommandItem>
          </R.CommandGroup>
        </R.Command>
        <R.DropdownMenu>
          <R.DropdownMenuTrigger>Options</R.DropdownMenuTrigger>
          <R.DropdownMenuContent>
            <R.DropdownMenuItem>Rename</R.DropdownMenuItem>
          </R.DropdownMenuContent>
        </R.DropdownMenu>
        <R.ContextMenu>
          <R.ContextMenuTrigger aria-label="Roadmap card">Roadmap</R.ContextMenuTrigger>
          <R.ContextMenuContent>
            <R.ContextMenuItem>Rename</R.ContextMenuItem>
          </R.ContextMenuContent>
        </R.ContextMenu>
      </div>,
    )
  })

  test("an open menu lists the same items as in React, and select presses the item with its risk", async () => {
    const host = document.createElement("div")
    document.body.append(host)
    const root = createRoot(host)
    await act(async () =>
      root.render(
        <RB.AgentBridge allow={() => true}>
          <R.DropdownMenu>
            <R.DropdownMenuTrigger>Options</R.DropdownMenuTrigger>
            <R.DropdownMenuContent>
              <R.DropdownMenuItem shortcut="R">Rename</R.DropdownMenuItem>
              <R.DropdownMenuItem disabled>Move</R.DropdownMenuItem>
              <R.DropdownMenuCheckboxItem checked>Pinned</R.DropdownMenuCheckboxItem>
              <R.DropdownMenuSub>
                <R.DropdownMenuSubTrigger>Share</R.DropdownMenuSubTrigger>
                <R.DropdownMenuSubContent>
                  <R.DropdownMenuItem>Copy link</R.DropdownMenuItem>
                </R.DropdownMenuSubContent>
              </R.DropdownMenuSub>
              <R.DropdownMenuItem destructive>Delete project</R.DropdownMenuItem>
            </R.DropdownMenuContent>
          </R.DropdownMenu>
        </RB.AgentBridge>,
      ),
    )
    await act(() => bridge()!.invoke("Options", "open"))
    const reactOpen = bridge()!.snapshot()
    await act(async () => root.unmount())
    host.remove()
    document.body.innerHTML = ""

    const { seen, on } = recorder()
    const requests: AgentRequest[] = []
    const mounted = await mountPage(
      <>
        <R.DropdownMenu>
          <R.DropdownMenuTrigger>Options</R.DropdownMenuTrigger>
          <R.DropdownMenuContent>
            <R.DropdownMenuItem shortcut="R" onSelect={() => on.renamed("Rename")}>Rename</R.DropdownMenuItem>
            <R.DropdownMenuItem disabled>Move</R.DropdownMenuItem>
            <R.DropdownMenuCheckboxItem checked>Pinned</R.DropdownMenuCheckboxItem>
            <R.DropdownMenuSub>
              <R.DropdownMenuSubTrigger>Share</R.DropdownMenuSubTrigger>
              <R.DropdownMenuSubContent><R.DropdownMenuItem>Copy link</R.DropdownMenuItem></R.DropdownMenuSubContent>
            </R.DropdownMenuSub>
            <R.DropdownMenuItem destructive>Delete project</R.DropdownMenuItem>
          </R.DropdownMenuContent>
        </R.DropdownMenu>
      </>,
      {
        allow: (request: AgentRequest) => {
          requests.push(request)
          return request.risk !== "destructive"
        },
      },
    )
    const api = bridge()!
    expect(api.snapshot().map((entry) => [entry.name, entry.kind, entry.state])).toEqual([["Options", "menu", { open: false }]])
    expect(await api.invoke("Options", "select", { value: "Rename" })).toMatchObject({ ok: false, reason: "failed" })
    expect(await api.invoke("Options", "open")).toMatchObject({ ok: true })
    await settle()
    expect(api.snapshot()).toEqual(reactOpen)
    expect(await api.invoke("Options", "select", { value: "Rename" })).toMatchObject({ ok: true })
    await settle()
    expect(seen.renamed).toEqual(["Rename"])
    expect(api.snapshot()[0].state).toEqual({ open: false })
    await api.invoke("Options", "open")
    await settle()
    expect(await api.invoke("Options", "select", { value: "Delete project" })).toMatchObject({ ok: false, reason: "refused" })
    expect(await api.invoke("Options", "close")).toMatchObject({ ok: true })
    await settle()
    expect(api.snapshot()[0].state).toEqual({ open: false })
    expect(requests.map((request) => [request.action, request.risk])).toEqual([
      ["select", undefined],
      ["open", undefined],
      ["select", undefined],
      ["open", undefined],
      ["select", "destructive"],
      ["close", undefined],
    ])
    mounted.destroy()
  })

  test("a ContextMenu stands for its trigger and opens by a right click on it, and a menu inside it keeps its own entry", async () => {
    const mounted = await mountPage(
      <>
        <R.ContextMenu>
          <R.ContextMenuTrigger aria-label="Roadmap card">
            Roadmap
            <R.DropdownMenu>
              <R.DropdownMenuTrigger>Card options</R.DropdownMenuTrigger>
              <R.DropdownMenuContent><R.DropdownMenuItem>Archive</R.DropdownMenuItem></R.DropdownMenuContent>
            </R.DropdownMenu>
          </R.ContextMenuTrigger>
          <R.ContextMenuContent>
            <R.ContextMenuItem>Rename</R.ContextMenuItem>
            <R.ContextMenuItem destructive>Delete</R.ContextMenuItem>
          </R.ContextMenuContent>
        </R.ContextMenu>
      </>,
      { allow: () => true },
    )
    const api = bridge()!
    expect(api.snapshot().map((entry) => [entry.name, entry.kind, entry.state])).toEqual([
      ["Roadmap card", "contextmenu", { open: false }],
      ["Card options", "menu", { open: false }],
    ])
    expect(await api.invoke("Roadmap card", "open")).toMatchObject({ ok: true })
    await settle()
    expect(api.snapshot().find((entry) => entry.kind === "contextmenu")).toMatchObject({
      name: "Roadmap card",
      kind: "contextmenu",
      state: {
        open: true,
        items: [
          { label: "Rename", kind: "item", disabled: false },
          { label: "Delete", kind: "item", disabled: false, risk: "destructive" },
        ],
      },
    })
    mounted.destroy()
  })

  test("actions open sections, rate, set times, move items, walk trees and run commands through each component", async () => {
    const { seen, on } = recorder()
    const mounted = await mountPage(
      <>
        <R.Accordion aria-label="FAQ" defaultValue="billing">
          <R.AccordionItem value="billing"><R.AccordionTrigger>Billing</R.AccordionTrigger><R.AccordionContent>Invoices</R.AccordionContent></R.AccordionItem>
          <R.AccordionItem value="security"><R.AccordionTrigger>Security</R.AccordionTrigger><R.AccordionContent>Two-step</R.AccordionContent></R.AccordionItem>
        </R.Accordion>
        <R.Collapsible onOpenChange={on.details}>
          <R.CollapsibleTrigger>Details</R.CollapsibleTrigger>
          <R.CollapsibleContent><R.Button>Edit details</R.Button></R.CollapsibleContent>
        </R.Collapsible>
        <R.Rating aria-label="Your rating" defaultValue={2} onValueChange={on.rating} />
        <R.TimePicker aria-label="Start time" minuteStep={15} onValueChange={on.time} />
        <R.SortableList label="Widgets" onValueChange={on.order}>
          <R.SortableListItem value="sales" label="Sales" />
          <R.SortableListItem value="traffic" label="Traffic" />
          <R.SortableListItem value="goals" label="Goals" disabled />
        </R.SortableList>
        <R.Tree aria-label="Files" onValueChange={on.files} onAction={on.open}>
          <R.TreeItem value="src" label="src"><R.TreeItem value="app" label="app.tsx" /></R.TreeItem>
          <R.TreeItem value="readme" label="README.md" />
        </R.Tree>
        <R.Command label="Find an action">
          <R.CommandGroup heading="Workspace">
            <R.CommandItem value="create" onSelect={on.command}>Create project</R.CommandItem>
            <R.CommandItem value="theme" onSelect={on.command}>Change theme</R.CommandItem>
          </R.CommandGroup>
        </R.Command>
      </>,
      { allow: () => true },
    )
    const api = bridge()!
    expect(await api.invoke("FAQ", "expand", { value: "Security" })).toMatchObject({ ok: true, entry: { state: { value: "security" } } })
    expect(await api.invoke("FAQ", "collapse", { value: "security" })).toMatchObject({ ok: true, entry: { state: { value: null } } })
    expect(await api.invoke("Details", "expand")).toMatchObject({ ok: true, entry: { state: { open: true } } })
    await settle()
    expect(api.snapshot().map((entry) => entry.name)).toContain("Edit details")
    expect(await api.invoke("Details", "collapse")).toMatchObject({ ok: true, entry: { state: { open: false } } })
    expect(await api.invoke("Your rating", "setValue", { value: 4 })).toMatchObject({ ok: true, entry: { state: { value: 4 } } })
    expect(await api.invoke("Your rating", "setValue", { value: 3.5 })).toMatchObject({ ok: false, reason: "failed" })
    expect(await api.invoke("Start time", "setValue", { value: "09:30" })).toMatchObject({ ok: true, entry: { state: { value: "09:30" } } })
    expect(await api.invoke("Start time", "setValue", { value: "09:20" })).toMatchObject({ ok: false, reason: "failed" })
    expect(await api.invoke("Widgets", "moveDown", { value: "Sales" })).toMatchObject({ ok: true, entry: { state: { value: ["traffic", "sales", "goals"] } } })
    expect(await api.invoke("Widgets", "setValue", { value: ["sales"] })).toMatchObject({ ok: false, reason: "failed" })
    expect(await api.invoke("Files", "select", { value: "app.tsx" })).toMatchObject({ ok: false, reason: "failed" })
    expect(await api.invoke("Files", "expand", { value: "src" })).toMatchObject({ ok: true, entry: { state: { expanded: ["src"] } } })
    expect(await api.invoke("Files", "select", { value: "app.tsx" })).toMatchObject({ ok: true, entry: { state: { value: ["app"] } } })
    expect(await api.invoke("Files", "activate", { value: "readme" })).toMatchObject({ ok: true, entry: { state: { value: ["readme"] } } })
    expect(await api.invoke("Find an action", "search", { value: "theme" })).toMatchObject({
      ok: true,
      entry: { state: { search: "theme", options: [{ value: "theme", label: "Change theme", disabled: false }] } },
    })
    expect(await api.invoke("Find an action", "select", { value: "create" })).toMatchObject({ ok: true })
    expect(seen).toEqual({
      details: [true, false],
      rating: [4],
      time: ["09:30"],
      order: [["traffic", "sales", "goals"]],
      files: [["app"], ["readme"]],
      open: ["readme"],
      command: ["create"],
    })
    mounted.destroy()
  })

  test("a Toast is listed while it shows, with no actions", async () => {
    const mounted = await mountPage(<R.Toaster />)
    expect(bridge()!.snapshot()).toEqual([])
    toast({ variant: "success", title: "Changes saved", description: "Your profile is up to date." })
    await settle()
    expect(bridge()!.snapshot().find((entry) => entry.kind === "toast")).toMatchObject({
      name: "Changes saved",
      actions: [],
      state: { variant: "success", title: "Changes saved", description: "Your profile is up to date." },
    })
    toast.dismiss()
    mounted.destroy()
  })
})
