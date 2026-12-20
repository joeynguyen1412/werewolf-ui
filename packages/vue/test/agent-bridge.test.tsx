import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, describe, expect, test } from "vitest"
import { defineComponent, h, type VNodeChild } from "vue"
import { flushPromises, mount } from "@vue/test-utils"

import * as RB from "@/registry/werewolf/lib/agent-bridge"
import * as VB from "@/registry/werewolf/vue/lib/agent-bridge"
import { currentAgentRequest } from "@/registry/werewolf/vue/lib/agent-bridge"
import type { AgentBridgeApi, AgentRequest, AgentSnapshotEntry } from "@/registry/werewolf/lib/agent-core"
import * as R from "./helpers/react-parts"
import * as V from "./helpers/vue-parts"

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

/** Mounts the Vue tree inside Vue's AgentBridge. */
async function mountVue(render: () => VNodeChild, props: Record<string, unknown> = {}) {
  const App = defineComponent(() => () => h(VB.AgentBridge, props, { default: render }))
  const wrapper = mount(App, { attachTo: document.body })
  await flushPromises()
  return wrapper
}

async function vueSnapshot(render: () => VNodeChild): Promise<AgentSnapshotEntry[]> {
  const wrapper = await mountVue(render)
  const entries = bridge()!.snapshot()
  wrapper.unmount()
  return entries
}

async function expectSameSnapshot(react: React.ReactNode, vue: () => VNodeChild) {
  const a = await reactSnapshot(react)
  const b = await vueSnapshot(vue)
  expect(b).toEqual(a)
  expect(b.length).toBeGreaterThan(0)
}

describe("Vue AgentBridge", () => {
  test("without a bridge nothing is published", async () => {
    const wrapper = mount(V.Input, { props: { ariaLabel: "Email" }, attachTo: document.body })
    await flushPromises()
    expect(bridge()).toBeUndefined()
    wrapper.unmount()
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
      () =>
        h("form", [
          h("label", { for: "email" }, "Email"),
          h(V.Input, { id: "email", defaultValue: "a@b.co" }),
          h(V.Input, { ariaLabel: "Password", type: "password" }),
          h("div", { "data-agent-sensitive": "" }, [h(V.Input, { ariaLabel: "Secret note" })]),
          h(V.Textarea, { "aria-label": "Message", defaultValue: "Hello" }),
          h(V.Composer, { label: "Reply" }),
          h(V.PhoneInput, { "aria-label": "Phone" }),
          h(V.Switch, { "aria-label": "Email alerts", defaultChecked: true }),
          h(V.Checkbox, { "aria-label": "Accept terms", disabled: true }),
          h(V.Toggle, { "aria-label": "Bold" }, () => "B"),
          h(V.RadioGroup, { "aria-label": "Plan", defaultValue: "free" }, () => [
            h(V.RadioGroupItem, { value: "free", "aria-label": "Free" }),
            h(V.RadioGroupItem, { value: "pro", "aria-label": "Pro" }),
            h(V.RadioGroupItem, { value: "team", "aria-label": "Team", disabled: true }),
          ]),
          h(V.Tabs, { defaultValue: "general" }, () => [
            h(V.TabsList, { "aria-label": "Settings" }, () => [
              h(V.TabsTrigger, { value: "general" }, () => "General"),
              h(V.TabsTrigger, { value: "billing" }, () => "Billing"),
            ]),
            h(V.TabsContent, { value: "general" }, () => "General settings"),
          ]),
          h(V.ToggleGroup, { type: "multiple", "aria-label": "Format", defaultValue: ["bold"] }, () => [
            h(V.ToggleGroupItem, { value: "bold", "aria-label": "Bold text" }, () => "B"),
            h(V.ToggleGroupItem, { value: "italic", "aria-label": "Italic text" }, () => "I"),
          ]),
          h(V.Button, { type: "submit" }, () => "Save"),
          h(V.Link, { href: "/help" }, () => "Help"),
        ]),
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
      () =>
        h(V.Dialog, { defaultOpen: true }, () =>
          h(V.DialogContent, null, () => [
            h(V.DialogTitle, null, () => "Rename file"),
            h(V.DialogDescription, null, () => "Pick a new name."),
            h(V.Input, { ariaLabel: "Name" }),
          ]),
        ),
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
      () =>
        h(V.AlertDialog, { defaultOpen: true }, () =>
          h(V.AlertDialogContent, null, () => [
            h(V.AlertDialogTitle, null, () => "Delete file?"),
            h(V.AlertDialogDescription, null, () => "This cannot be undone."),
            h(V.AlertDialogCancel, null, () => "Cancel"),
            h(V.AlertDialogAction, { variant: "destructive" }, () => "Delete"),
          ]),
        ),
    )
    await expectSameSnapshot(
      <R.Sheet defaultOpen>
        <R.SheetContent>
          <R.SheetTitle>Filters</R.SheetTitle>
          <R.Switch aria-label="Only open" />
        </R.SheetContent>
      </R.Sheet>,
      () => h(V.Sheet, { defaultOpen: true }, () => h(V.SheetContent, null, () => [h(V.SheetTitle, null, () => "Filters"), h(V.Switch, { "aria-label": "Only open" })])),
    )
  })

  test("invoke runs through the component's own v-model and reports the new state", async () => {
    const emails: [string, string | undefined][] = []
    const requests: AgentRequest[] = []
    const checked: unknown[] = []
    const wrapper = await mountVue(
      () => [
        h(V.Input, {
          ariaLabel: "Email",
          "onUpdate:modelValue": (value: string) => emails.push([value, currentAgentRequest()?.source]),
        }),
        h(V.Switch, { "aria-label": "Email alerts", "onUpdate:checked": (value: boolean | undefined) => checked.push(value) }),
        h(V.RadioGroup, { "aria-label": "Plan", defaultValue: "free" }, () => [
          h(V.RadioGroupItem, { value: "free", "aria-label": "Free" }),
          h(V.RadioGroupItem, { value: "pro", "aria-label": "Pro" }),
        ]),
        h(V.ToggleGroup, { type: "single", "aria-label": "Align", defaultValue: "left" }, () => [
          h(V.ToggleGroupItem, { value: "left", "aria-label": "Left" }, () => "L"),
          h(V.ToggleGroupItem, { value: "right", "aria-label": "Right" }, () => "R"),
        ]),
        h(V.Toggle, { "aria-label": "Bold" }, () => "B"),
      ],
      { allow: () => true, onRequest: (request: AgentRequest) => requests.push(request) },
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
    wrapper.unmount()
    expect(bridge()).toBeUndefined()
  })

  test("without allow the bridge is read-only, and expose false keeps it off window", async () => {
    const wrapper = await mountVue(() => h(V.Input, { ariaLabel: "Email" }))
    expect(await bridge()!.invoke("Email", "setValue", { value: "x" })).toMatchObject({ ok: false, reason: "read-only" })
    wrapper.unmount()
    let api: AgentBridgeApi | null = null
    const Assistant = defineComponent(() => {
      api = VB.useAgentBridge()
      return () => null
    })
    const hidden = await mountVue(() => [h(Assistant), h(V.Input, { ariaLabel: "Email" })], { expose: false })
    expect(bridge()).toBeUndefined()
    expect(api!.snapshot().map((entry) => entry.name)).toEqual(["Email"])
    hidden.unmount()
  })

  test("a Dialog closes through Escape, so its own v-model decides", async () => {
    const open: unknown[] = []
    const wrapper = await mountVue(
      () =>
        h(V.Dialog, { defaultOpen: true, "onUpdate:open": (value: boolean | undefined) => open.push(value) }, () =>
          h(V.DialogContent, null, () => [h(V.DialogTitle, null, () => "Rename file")]),
        ),
      { allow: () => true },
    )
    expect(bridge()!.snapshot()[0]).toMatchObject({ name: "Rename file", kind: "dialog", actions: ["close"] })
    expect(await bridge()!.invoke("Rename file", "close")).toMatchObject({ ok: true })
    expect(open).toEqual([false])
    wrapper.unmount()
  })
})

describe("Vue AgentBridge values", () => {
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
      () =>
        h("form", [
          h(V.NumberInput, { "aria-label": "Seats", defaultValue: 4, min: 1, max: 10 }),
          h(V.NumberInput, { "aria-label": "Budget", readOnly: true, defaultValue: 20 }),
          h(V.Counter, { ariaLabel: "Guests", defaultValue: 2, min: 1, max: 8 }),
          h(V.Tokenizer, { "aria-label": "Tags", defaultValue: ["design"], max: 3 }),
          h(V.Slider, { ariaLabel: "Volume", defaultValue: [60], step: 5 }),
          h(V.Slider, { ariaLabel: "Price", defaultValue: [20, 80], minStepsBetweenThumbs: 2 }),
          h("label", { for: "fruit" }, "Fruit"),
          h(V.Combobox, { id: "fruit", placeholder: "Pick a fruit", emptyText: "No fruit", defaultValue: "pear" }, () => [
            h(V.ComboboxItem, { value: "apricot" }, () => "Apricot"),
            h(V.ComboboxItem, { value: "pear" }, () => "Pear"),
            h(V.ComboboxItem, { value: "plum", disabled: true }, () => "Plum"),
          ]),
          h(V.DatePicker, { ariaLabel: "Start", defaultValue: day }),
          h(V.DatePicker, { ariaLabel: "Trip", mode: "range", placeholder: "Pick dates" }),
          h(V.Select, { defaultValue: "editor", required: true }, () => [
            h(V.SelectTrigger, { "aria-label": "Role" }, () => h(V.SelectValue, { placeholder: "Choose a role" })),
            h(V.SelectContent, null, () => [
              h(V.SelectItem, { value: "viewer" }, () => "Viewer"),
              h(V.SelectItem, { value: "editor" }, () => "Editor"),
              h(V.SelectItem, { value: "owner", disabled: true }, () => "Owner"),
            ]),
          ]),
        ]),
    )
  })

  test("actions change the value through each component's own v-model", async () => {
    const seen: Record<string, unknown[]> = {}
    const on = (name: string) => (value: unknown) => (seen[name] ??= []).push(value)
    const wrapper = await mountVue(
      () => [
        h(V.NumberInput, { "aria-label": "Seats", defaultValue: 4, min: 1, max: 10, "onUpdate:value": on("seats") }),
        h(V.Counter, { ariaLabel: "Guests", defaultValue: 2, min: 1, max: 8, "onUpdate:value": on("guests") }),
        h(V.Tokenizer, { "aria-label": "Tags", defaultValue: ["design"], max: 3, "onUpdate:value": on("tags") }),
        h(V.Slider, { ariaLabel: "Volume", defaultValue: [60], step: 5, "onUpdate:value": on("volume"), onCommit: on("volumeCommit") }),
        h(V.Combobox, { "aria-label": "Fruit", emptyText: "No fruit", "onUpdate:value": on("fruit") }, () => [
          h(V.ComboboxItem, { value: "apricot" }, () => "Apricot"),
          h(V.ComboboxItem, { value: "pear" }, () => "Pear"),
        ]),
        h(V.DatePicker, { ariaLabel: "Start", minDate: new Date(2030, 2, 10), "onUpdate:value": on("start") }),
        h(V.Select, { "onUpdate:value": on("role") }, () => [
          h(V.SelectTrigger, { "aria-label": "Role" }, () => h(V.SelectValue, { placeholder: "Choose a role" })),
          h(V.SelectContent, null, () => [h(V.SelectItem, { value: "viewer" }, () => "Viewer"), h(V.SelectItem, { value: "editor" }, () => "Editor")]),
        ]),
      ],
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
      start: [new Date(2030, 2, 12)],
      role: ["editor"],
    })
    wrapper.unmount()
  })
})

describe("Vue AgentBridge sections, lists and menus", () => {
  test("sections, ratings, times, lists, trees, commands and menus list the same entries as in React", async () => {
    await expectSameSnapshot(
      <main>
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
      </main>,
      () =>
        h("main", [
          h(V.Accordion, { "aria-label": "FAQ", defaultValue: "billing" }, () => [
            h(V.AccordionItem, { value: "billing" }, () => [h(V.AccordionTrigger, null, () => "Billing"), h(V.AccordionContent, null, () => "Invoices")]),
            h(V.AccordionItem, { value: "security", disabled: true }, () => [
              h(V.AccordionTrigger, null, () => "Security"),
              h(V.AccordionContent, null, () => "Two-step sign-in"),
            ]),
          ]),
          h(V.Collapsible, null, () => [h(V.CollapsibleTrigger, null, () => "Details"), h(V.CollapsibleContent, null, () => "More")]),
          h(V.Rating, { ariaLabel: "Your rating", defaultValue: 2 }),
          h(V.Rating, { value: 4, readOnly: true }),
          h(V.TimePicker, { ariaLabel: "Start time", minuteStep: 15, defaultValue: "09:30" }),
          h(V.SortableList, { label: "Widgets" }, () => [h(V.SortableListItem, { value: "sales", label: "Sales" }), h(V.SortableListItem, { value: "goals", label: "Goals", disabled: true })]),
          h(V.Tree, { "aria-label": "Files", defaultExpanded: ["src"], defaultValue: ["app"] }, () => [
            h(V.TreeItem, { value: "src", label: "src" }, () => [h(V.TreeItem, { value: "app", label: "app.tsx" }), h(V.TreeItem, { value: "lib", label: "lib.ts", disabled: true })]),
            h(V.TreeItem, { value: "readme", label: "README.md" }),
          ]),
          h(V.Command, { label: "Find an action" }, () =>
            h(V.CommandGroup, { heading: "Workspace" }, () => [
              h(V.CommandItem, { value: "create" }, () => "Create project"),
              h(V.CommandItem, { value: "remove", disabled: true }, () => "Remove project"),
            ]),
          ),
          h(V.DropdownMenu, null, () => [
            h(V.DropdownMenuTrigger, null, () => "Options"),
            h(V.DropdownMenuContent, null, () => h(V.DropdownMenuItem, null, () => "Rename")),
          ]),
          h(V.ContextMenu, null, () => [
            h(V.ContextMenuTrigger, { "aria-label": "Roadmap card" }, () => "Roadmap"),
            h(V.ContextMenuContent, null, () => h(V.ContextMenuItem, null, () => "Rename")),
          ]),
        ]),
    )
  })

  test("an open menu lists the same items as in React, and select presses the item with its risk", async () => {
    const reactMenu = (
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
    )
    const host = document.createElement("div")
    document.body.append(host)
    const root = createRoot(host)
    await act(async () => root.render(<RB.AgentBridge allow={() => true}>{reactMenu}</RB.AgentBridge>))
    await act(() => bridge()!.invoke("Options", "open"))
    const reactOpen = bridge()!.snapshot()
    await act(async () => root.unmount())
    host.remove()
    document.body.innerHTML = ""

    const renamed: unknown[] = []
    const requests: AgentRequest[] = []
    const wrapper = await mountVue(
      () =>
        h(V.DropdownMenu, null, () => [
          h(V.DropdownMenuTrigger, null, () => "Options"),
          h(V.DropdownMenuContent, null, () => [
            h(V.DropdownMenuItem, { shortcut: "R", onSelect: () => renamed.push("Rename") }, () => "Rename"),
            h(V.DropdownMenuItem, { disabled: true }, () => "Move"),
            h(V.DropdownMenuCheckboxItem, { checked: true }, () => "Pinned"),
            h(V.DropdownMenuSub, null, () => [
              h(V.DropdownMenuSubTrigger, null, () => "Share"),
              h(V.DropdownMenuSubContent, null, () => h(V.DropdownMenuItem, null, () => "Copy link")),
            ]),
            h(V.DropdownMenuItem, { destructive: true }, () => "Delete project"),
          ]),
        ]),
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
    await flushPromises()
    expect(api.snapshot()).toEqual(reactOpen)
    expect(await api.invoke("Options", "select", { value: "Rename" })).toMatchObject({ ok: true })
    await flushPromises()
    expect(renamed).toEqual(["Rename"])
    expect(api.snapshot()[0].state).toEqual({ open: false })
    await api.invoke("Options", "open")
    await flushPromises()
    expect(await api.invoke("Options", "select", { value: "Delete project" })).toMatchObject({ ok: false, reason: "refused" })
    expect(await api.invoke("Options", "close")).toMatchObject({ ok: true })
    await flushPromises()
    expect(api.snapshot()[0].state).toEqual({ open: false })
    expect(requests.map((request) => [request.action, request.risk])).toEqual([
      ["select", undefined],
      ["open", undefined],
      ["select", undefined],
      ["open", undefined],
      ["select", "destructive"],
      ["close", undefined],
    ])
    wrapper.unmount()
  })

  test("a ContextMenu stands for its trigger and opens by a right click on it", async () => {
    const wrapper = await mountVue(
      () =>
        h(V.ContextMenu, null, () => [
          h(V.ContextMenuTrigger, { "aria-label": "Roadmap card" }, () => "Roadmap"),
          h(V.ContextMenuContent, null, () => [h(V.ContextMenuItem, null, () => "Rename"), h(V.ContextMenuItem, { destructive: true }, () => "Delete")]),
        ]),
      { allow: () => true },
    )
    const api = bridge()!
    expect(api.snapshot().map((entry) => [entry.name, entry.kind, entry.state])).toEqual([["Roadmap card", "contextmenu", { open: false }]])
    expect(await api.invoke("Roadmap card", "open")).toMatchObject({ ok: true })
    await flushPromises()
    expect(api.snapshot()[0]).toMatchObject({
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
    wrapper.unmount()
  })

  test("actions open sections, rate, set times, move items, walk trees and run commands through each component", async () => {
    const seen: Record<string, unknown[]> = {}
    const on = (name: string) => (value: unknown) => (seen[name] ??= []).push(value)
    const wrapper = await mountVue(
      () => [
        h(V.Accordion, { "aria-label": "FAQ", defaultValue: "billing" }, () => [
          h(V.AccordionItem, { value: "billing" }, () => [h(V.AccordionTrigger, null, () => "Billing"), h(V.AccordionContent, null, () => "Invoices")]),
          h(V.AccordionItem, { value: "security" }, () => [h(V.AccordionTrigger, null, () => "Security"), h(V.AccordionContent, null, () => "Two-step")]),
        ]),
        h(V.Collapsible, { "onUpdate:open": on("details") }, () => [
          h(V.CollapsibleTrigger, null, () => "Details"),
          h(V.CollapsibleContent, null, () => h(V.Button, null, () => "Edit details")),
        ]),
        h(V.Rating, { ariaLabel: "Your rating", defaultValue: 2, "onUpdate:value": on("rating") }),
        h(V.TimePicker, { ariaLabel: "Start time", minuteStep: 15, "onUpdate:value": on("time") }),
        h(V.SortableList, { label: "Widgets", "onUpdate:value": on("order") }, () => [
          h(V.SortableListItem, { value: "sales", label: "Sales" }),
          h(V.SortableListItem, { value: "traffic", label: "Traffic" }),
          h(V.SortableListItem, { value: "goals", label: "Goals", disabled: true }),
        ]),
        h(V.Tree, { "aria-label": "Files", "onUpdate:value": on("files"), onAction: on("open") }, () => [
          h(V.TreeItem, { value: "src", label: "src" }, () => [h(V.TreeItem, { value: "app", label: "app.tsx" })]),
          h(V.TreeItem, { value: "readme", label: "README.md" }),
        ]),
        h(V.Command, { label: "Find an action" }, () =>
          h(V.CommandGroup, { heading: "Workspace" }, () => [
            h(V.CommandItem, { value: "create", onSelect: on("command") }, () => "Create project"),
            h(V.CommandItem, { value: "theme", onSelect: on("command") }, () => "Change theme"),
          ]),
        ),
      ],
      { allow: () => true },
    )
    const api = bridge()!
    expect(await api.invoke("FAQ", "expand", { value: "Security" })).toMatchObject({ ok: true, entry: { state: { value: "security" } } })
    expect(await api.invoke("FAQ", "collapse", { value: "security" })).toMatchObject({ ok: true, entry: { state: { value: null } } })
    expect(await api.invoke("Details", "expand")).toMatchObject({ ok: true, entry: { state: { open: true } } })
    await flushPromises()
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
    wrapper.unmount()
  })

  test("a Toast is listed while it shows, with no actions", async () => {
    const wrapper = await mountVue(() => h(V.Toaster))
    expect(bridge()!.snapshot()).toEqual([])
    V.toast({ variant: "success", title: "Changes saved", description: "Your profile is up to date." })
    await flushPromises()
    expect(bridge()!.snapshot().find((entry) => entry.kind === "toast")).toMatchObject({
      name: "Changes saved",
      actions: [],
      state: { variant: "success", title: "Changes saved", description: "Your profile is up to date." },
    })
    V.toast.dismiss?.()
    wrapper.unmount()
  })
})

