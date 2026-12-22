import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { tick } from "svelte"
import { afterEach, describe, expect, test } from "vitest"

import * as RB from "@/registry/werewolf/lib/agent-bridge"
import type { AgentBridgeApi, AgentRequest, AgentSnapshotEntry } from "@/registry/werewolf/lib/agent-core"
import { currentAgentRequest } from "@/registry/werewolf/svelte/lib/agent-bridge.svelte"
import { toast } from "@/registry/werewolf/svelte/ui/toast"
import * as R from "./helpers/react-parts"
import { mountSvelte, sv, svelteComponent, ui } from "./helpers/parity"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

const bridge = () => (window as Window & { __werewolfAgentBridge?: AgentBridgeApi }).__werewolfAgentBridge
const settle = async () => {
  await tick()
  await new Promise((resolve) => setTimeout(resolve, 0))
  await tick()
}

afterEach(() => {
  document.body.innerHTML = ""
})

const BRIDGE = `import AgentBridge from "@/registry/werewolf/svelte/lib/agent-bridge.svelte"`

/**
 * A Svelte page with the markup inside the Svelte AgentBridge. The bridge takes allow, onRequest and expose from the
 * page's props; every other prop is in `on`, for the handlers the markup passes to the components.
 */
const page = (imports: string[], markup: string) =>
  sv(
    [BRIDGE, ...imports],
    `<AgentBridge {allow} {onRequest} {expose}>\n${markup}\n</AgentBridge>`,
    `  let { allow = undefined, onRequest = undefined, expose = true, on = {} }: Record<string, any> = $props()`,
  )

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

async function mountPage(source: string, props: Record<string, unknown> = {}) {
  const mounted = await mountSvelte(source, props)
  await settle()
  return mounted
}

async function svelteSnapshot(source: string): Promise<AgentSnapshotEntry[]> {
  const mounted = await mountPage(source)
  const entries = bridge()!.snapshot()
  mounted.destroy()
  return entries
}

async function expectSameSnapshot(react: React.ReactNode, source: string) {
  const a = await reactSnapshot(react)
  document.body.innerHTML = ""
  const b = await svelteSnapshot(source)
  expect(b).toEqual(a)
  expect(b.length).toBeGreaterThan(0)
}

const recorder = () => {
  const seen: Record<string, unknown[]> = {}
  const on = new Proxy({} as Record<string, (value: unknown) => void>, { get: (_, name: string) => (value: unknown) => (seen[name] ??= []).push(value) })
  return { seen, on }
}

describe("Svelte AgentBridge", () => {
  test("without a bridge nothing is published", async () => {
    const mounted = await mountPage(sv(ui("input", "Input"), `<Input aria-label="Email" />`))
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
      page(
        [
          ui("input", "Input"),
          ui("textarea", "Textarea"),
          ui("composer", "Composer"),
          ui("phone-input", "PhoneInput"),
          ui("switch", "Switch"),
          ui("checkbox", "Checkbox"),
          ui("toggle", "Toggle"),
          ui("radio-group", "RadioGroup", "RadioGroupItem"),
          ui("tabs", "Tabs", "TabsList", "TabsTrigger", "TabsContent"),
          ui("toggle-group", "ToggleGroup", "ToggleGroupItem"),
          ui("button", "Button"),
          ui("link", "Link"),
        ],
        `<form>
  <label for="email">Email</label>
  <Input id="email" defaultValue="a@b.co" />
  <Input aria-label="Password" type="password" />
  <div data-agent-sensitive>
    <Input aria-label="Secret note" />
  </div>
  <Textarea aria-label="Message" defaultValue="Hello" />
  <Composer label="Reply" />
  <PhoneInput aria-label="Phone" />
  <Switch aria-label="Email alerts" defaultChecked />
  <Checkbox aria-label="Accept terms" disabled />
  <Toggle aria-label="Bold">B</Toggle>
  <RadioGroup aria-label="Plan" defaultValue="free">
    <RadioGroupItem value="free" aria-label="Free" />
    <RadioGroupItem value="pro" aria-label="Pro" />
    <RadioGroupItem value="team" aria-label="Team" disabled />
  </RadioGroup>
  <Tabs defaultValue="general">
    <TabsList aria-label="Settings">
      <TabsTrigger value="general">General</TabsTrigger>
      <TabsTrigger value="billing">Billing</TabsTrigger>
    </TabsList>
    <TabsContent value="general">General settings</TabsContent>
  </Tabs>
  <ToggleGroup type="multiple" aria-label="Format" defaultValue={["bold"]}>
    <ToggleGroupItem value="bold" aria-label="Bold text">B</ToggleGroupItem>
    <ToggleGroupItem value="italic" aria-label="Italic text">I</ToggleGroupItem>
  </ToggleGroup>
  <Button type="submit">Save</Button>
  <Link href="/help">Help</Link>
</form>`,
      ),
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
      page(
        [ui("dialog", "Dialog", "DialogContent", "DialogTitle", "DialogDescription"), ui("input", "Input")],
        `<Dialog defaultOpen>
  <DialogContent>
    <DialogTitle>Rename file</DialogTitle>
    <DialogDescription>Pick a new name.</DialogDescription>
    <Input aria-label="Name" />
  </DialogContent>
</Dialog>`,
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
      page(
        [ui("alert-dialog", "AlertDialog", "AlertDialogContent", "AlertDialogTitle", "AlertDialogDescription", "AlertDialogCancel", "AlertDialogAction")],
        `<AlertDialog defaultOpen>
  <AlertDialogContent>
    <AlertDialogTitle>Delete file?</AlertDialogTitle>
    <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
    <AlertDialogCancel>Cancel</AlertDialogCancel>
    <AlertDialogAction variant="destructive">Delete</AlertDialogAction>
  </AlertDialogContent>
</AlertDialog>`,
      ),
    )
    await expectSameSnapshot(
      <R.Sheet defaultOpen>
        <R.SheetContent>
          <R.SheetTitle>Filters</R.SheetTitle>
          <R.Switch aria-label="Only open" />
        </R.SheetContent>
      </R.Sheet>,
      page(
        [ui("sheet", "Sheet", "SheetContent", "SheetTitle"), ui("switch", "Switch")],
        `<Sheet defaultOpen>
  <SheetContent>
    <SheetTitle>Filters</SheetTitle>
    <Switch aria-label="Only open" />
  </SheetContent>
</Sheet>`,
      ),
    )
  })

  test("invoke runs through the component's own change and reports the new state", async () => {
    const emails: [string, string | undefined][] = []
    const requests: AgentRequest[] = []
    const checked: unknown[] = []
    const mounted = await mountPage(
      page(
        [ui("input", "Input"), ui("switch", "Switch"), ui("radio-group", "RadioGroup", "RadioGroupItem"), ui("toggle-group", "ToggleGroup", "ToggleGroupItem"), ui("toggle", "Toggle")],
        `<Input aria-label="Email" onValueChange={on.email} />
<Switch aria-label="Email alerts" onCheckedChange={on.checked} />
<RadioGroup aria-label="Plan" defaultValue="free">
  <RadioGroupItem value="free" aria-label="Free" />
  <RadioGroupItem value="pro" aria-label="Pro" />
</RadioGroup>
<ToggleGroup type="single" aria-label="Align" defaultValue="left">
  <ToggleGroupItem value="left" aria-label="Left">L</ToggleGroupItem>
  <ToggleGroupItem value="right" aria-label="Right">R</ToggleGroupItem>
</ToggleGroup>
<Toggle aria-label="Bold">B</Toggle>`,
      ),
      {
        allow: () => true,
        onRequest: (request: AgentRequest) => requests.push(request),
        on: { email: (value: string) => emails.push([value, currentAgentRequest()?.source]), checked: (value: boolean) => checked.push(value) },
      },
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
    const mounted = await mountPage(page([ui("input", "Input")], `<Input aria-label="Email" />`))
    expect(await bridge()!.invoke("Email", "setValue", { value: "x" })).toMatchObject({ ok: false, reason: "read-only" })
    mounted.destroy()
    let api: AgentBridgeApi | null = null
    const Assistant = await svelteComponent(
      sv(`import { useAgentBridge } from "@/registry/werewolf/svelte/lib/agent-bridge.svelte"`, "", `  let { report }: { report: (api: unknown) => void } = $props()\n  // svelte-ignore state_referenced_locally\n  report(useAgentBridge())`),
    )
    const hidden = await mountPage(page([ui("input", "Input")], `<on.Assistant report={on.report} />\n<Input aria-label="Email" />`), {
      expose: false,
      on: { Assistant, report: (value: AgentBridgeApi | null) => (api = value) },
    })
    expect(bridge()).toBeUndefined()
    expect(api!.snapshot().map((entry) => entry.name)).toEqual(["Email"])
    hidden.destroy()
  })

  test("a Dialog closes through Escape, so its own change decides", async () => {
    const { seen, on } = recorder()
    const mounted = await mountPage(
      page(
        [ui("dialog", "Dialog", "DialogContent", "DialogTitle")],
        `<Dialog defaultOpen onOpenChange={on.open}>
  <DialogContent><DialogTitle>Rename file</DialogTitle></DialogContent>
</Dialog>`,
      ),
      { allow: () => true, on },
    )
    expect(bridge()!.snapshot()[0]).toMatchObject({ name: "Rename file", kind: "dialog", actions: ["close"] })
    expect(await bridge()!.invoke("Rename file", "close")).toMatchObject({ ok: true })
    expect(seen.open).toEqual([false])
    mounted.destroy()
  })
})

describe("Svelte AgentBridge values", () => {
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
      page(
        [
          ui("number-input", "NumberInput"),
          ui("counter", "Counter"),
          ui("tokenizer", "Tokenizer"),
          ui("slider", "Slider"),
          ui("combobox", "Combobox", "ComboboxItem"),
          ui("date-picker", "DatePicker"),
          ui("select", "Select", "SelectTrigger", "SelectValue", "SelectContent", "SelectItem"),
        ],
        `<form>
  <NumberInput aria-label="Seats" defaultValue={4} min={1} max={10} />
  <NumberInput aria-label="Budget" readOnly defaultValue={20} />
  <Counter aria-label="Guests" defaultValue={2} min={1} max={8} />
  <Tokenizer aria-label="Tags" defaultValue={["design"]} max={3} />
  <Slider aria-label="Volume" defaultValue={[60]} step={5} />
  <Slider aria-label="Price" defaultValue={[20, 80]} minStepsBetweenThumbs={2} />
  <label for="fruit">Fruit</label>
  <Combobox id="fruit" placeholder="Pick a fruit" emptyText="No fruit" defaultValue="pear">
    <ComboboxItem value="apricot">Apricot</ComboboxItem>
    <ComboboxItem value="pear">Pear</ComboboxItem>
    <ComboboxItem value="plum" disabled>Plum</ComboboxItem>
  </Combobox>
  <DatePicker aria-label="Start" defaultValue={new Date(2030, 2, 12)} />
  <DatePicker aria-label="Trip" mode="range" placeholder="Pick dates" />
  <Select defaultValue="editor" required>
    <SelectTrigger aria-label="Role">
      <SelectValue placeholder="Choose a role" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="viewer">Viewer</SelectItem>
      <SelectItem value="editor">Editor</SelectItem>
      <SelectItem value="owner" disabled>Owner</SelectItem>
    </SelectContent>
  </Select>
</form>`,
      ),
    )
  })

  test("actions change the value through each component's own change", async () => {
    const { seen, on } = recorder()
    const mounted = await mountPage(
      page(
        [
          ui("number-input", "NumberInput"),
          ui("counter", "Counter"),
          ui("tokenizer", "Tokenizer"),
          ui("slider", "Slider"),
          ui("combobox", "Combobox", "ComboboxItem"),
          ui("date-picker", "DatePicker"),
          ui("select", "Select", "SelectTrigger", "SelectValue", "SelectContent", "SelectItem"),
        ],
        `<NumberInput aria-label="Seats" defaultValue={4} min={1} max={10} onValueChange={on.seats} />
<Counter aria-label="Guests" defaultValue={2} min={1} max={8} onValueChange={on.guests} />
<Tokenizer aria-label="Tags" defaultValue={["design"]} max={3} onValueChange={on.tags} />
<Slider aria-label="Volume" defaultValue={[60]} step={5} onValueChange={on.volume} onValueCommit={on.volumeCommit} />
<Combobox aria-label="Fruit" emptyText="No fruit" onValueChange={on.fruit}>
  <ComboboxItem value="apricot">Apricot</ComboboxItem>
  <ComboboxItem value="pear">Pear</ComboboxItem>
</Combobox>
<DatePicker aria-label="Start" minDate={new Date(2030, 2, 10)} onValueChange={on.start} />
<Select onValueChange={on.role}>
  <SelectTrigger aria-label="Role"><SelectValue placeholder="Choose a role" /></SelectTrigger>
  <SelectContent>
    <SelectItem value="viewer">Viewer</SelectItem>
    <SelectItem value="editor">Editor</SelectItem>
  </SelectContent>
</Select>`,
      ),
      { allow: () => true, on },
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

const SECTIONS = [
  ui("accordion", "Accordion", "AccordionItem", "AccordionTrigger", "AccordionContent"),
  ui("collapsible", "Collapsible", "CollapsibleTrigger", "CollapsibleContent"),
  ui("rating", "Rating"),
  ui("time-picker", "TimePicker"),
  ui("sortable-list", "SortableList", "SortableListItem"),
  ui("tree", "Tree", "TreeItem"),
  ui("command", "Command", "CommandGroup", "CommandItem"),
  ui("dropdown-menu", "DropdownMenu", "DropdownMenuTrigger", "DropdownMenuContent", "DropdownMenuItem", "DropdownMenuCheckboxItem", "DropdownMenuSub", "DropdownMenuSubTrigger", "DropdownMenuSubContent"),
  ui("context-menu", "ContextMenu", "ContextMenuTrigger", "ContextMenuContent", "ContextMenuItem"),
  ui("button", "Button"),
]

describe("Svelte AgentBridge sections, lists and menus", () => {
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
      page(
        SECTIONS,
        `<main>
  <Accordion aria-label="FAQ" defaultValue="billing">
    <AccordionItem value="billing">
      <AccordionTrigger>Billing</AccordionTrigger>
      <AccordionContent>Invoices</AccordionContent>
    </AccordionItem>
    <AccordionItem value="security" disabled>
      <AccordionTrigger>Security</AccordionTrigger>
      <AccordionContent>Two-step sign-in</AccordionContent>
    </AccordionItem>
  </Accordion>
  <Collapsible>
    <CollapsibleTrigger>Details</CollapsibleTrigger>
    <CollapsibleContent>More</CollapsibleContent>
  </Collapsible>
  <Rating aria-label="Your rating" defaultValue={2} />
  <Rating value={4} readOnly />
  <TimePicker aria-label="Start time" minuteStep={15} defaultValue="09:30" />
  <SortableList label="Widgets">
    <SortableListItem value="sales" label="Sales" />
    <SortableListItem value="goals" label="Goals" disabled />
  </SortableList>
  <Tree aria-label="Files" defaultExpanded={["src"]} defaultValue={["app"]}>
    <TreeItem value="src" label="src">
      <TreeItem value="app" label="app.tsx" />
      <TreeItem value="lib" label="lib.ts" disabled />
    </TreeItem>
    <TreeItem value="readme" label="README.md" />
  </Tree>
  <Command label="Find an action">
    <CommandGroup heading="Workspace">
      <CommandItem value="create">Create project</CommandItem>
      <CommandItem value="remove" disabled>Remove project</CommandItem>
    </CommandGroup>
  </Command>
  <DropdownMenu>
    <DropdownMenuTrigger>Options</DropdownMenuTrigger>
    <DropdownMenuContent>
      <DropdownMenuItem>Rename</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
  <ContextMenu>
    <ContextMenuTrigger aria-label="Roadmap card">Roadmap</ContextMenuTrigger>
    <ContextMenuContent>
      <ContextMenuItem>Rename</ContextMenuItem>
    </ContextMenuContent>
  </ContextMenu>
</main>`,
      ),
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
      page(
        SECTIONS,
        `<DropdownMenu>
  <DropdownMenuTrigger>Options</DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuItem shortcut="R" onSelect={() => on.renamed("Rename")}>Rename</DropdownMenuItem>
    <DropdownMenuItem disabled>Move</DropdownMenuItem>
    <DropdownMenuCheckboxItem checked>Pinned</DropdownMenuCheckboxItem>
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>Share</DropdownMenuSubTrigger>
      <DropdownMenuSubContent><DropdownMenuItem>Copy link</DropdownMenuItem></DropdownMenuSubContent>
    </DropdownMenuSub>
    <DropdownMenuItem destructive>Delete project</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>`,
      ),
      {
        allow: (request: AgentRequest) => {
          requests.push(request)
          return request.risk !== "destructive"
        },
        on,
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
      page(
        SECTIONS,
        `<ContextMenu>
  <ContextMenuTrigger aria-label="Roadmap card">
    Roadmap
    <DropdownMenu>
      <DropdownMenuTrigger>Card options</DropdownMenuTrigger>
      <DropdownMenuContent><DropdownMenuItem>Archive</DropdownMenuItem></DropdownMenuContent>
    </DropdownMenu>
  </ContextMenuTrigger>
  <ContextMenuContent>
    <ContextMenuItem>Rename</ContextMenuItem>
    <ContextMenuItem destructive>Delete</ContextMenuItem>
  </ContextMenuContent>
</ContextMenu>`,
      ),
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
      page(
        SECTIONS,
        `<Accordion aria-label="FAQ" defaultValue="billing">
  <AccordionItem value="billing"><AccordionTrigger>Billing</AccordionTrigger><AccordionContent>Invoices</AccordionContent></AccordionItem>
  <AccordionItem value="security"><AccordionTrigger>Security</AccordionTrigger><AccordionContent>Two-step</AccordionContent></AccordionItem>
</Accordion>
<Collapsible onOpenChange={on.details}>
  <CollapsibleTrigger>Details</CollapsibleTrigger>
  <CollapsibleContent><Button>Edit details</Button></CollapsibleContent>
</Collapsible>
<Rating aria-label="Your rating" defaultValue={2} onValueChange={on.rating} />
<TimePicker aria-label="Start time" minuteStep={15} onValueChange={on.time} />
<SortableList label="Widgets" onValueChange={on.order}>
  <SortableListItem value="sales" label="Sales" />
  <SortableListItem value="traffic" label="Traffic" />
  <SortableListItem value="goals" label="Goals" disabled />
</SortableList>
<Tree aria-label="Files" onValueChange={on.files} onAction={on.open}>
  <TreeItem value="src" label="src"><TreeItem value="app" label="app.tsx" /></TreeItem>
  <TreeItem value="readme" label="README.md" />
</Tree>
<Command label="Find an action">
  <CommandGroup heading="Workspace">
    <CommandItem value="create" onSelect={on.command}>Create project</CommandItem>
    <CommandItem value="theme" onSelect={on.command}>Change theme</CommandItem>
  </CommandGroup>
</Command>`,
      ),
      { allow: () => true, on },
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
    const mounted = await mountPage(page([ui("toast", "Toaster")], `<Toaster />`))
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
