// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import {
  AgentBridge,
  accessibleName,
  currentAgentRequest,
  isSensitiveElement,
  useAgentBridge,
  type AgentBridgeApi,
  type AgentRequest,
} from "@/registry/werewolf/lib/agent-bridge"
import { Button } from "@/registry/werewolf/ui/button"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { Combobox, ComboboxGroup, ComboboxItem } from "@/registry/werewolf/ui/combobox"
import { DatePicker } from "@/registry/werewolf/ui/date-picker"
import { type DateRange } from "@/registry/werewolf/ui/calendar"
import { Input } from "@/registry/werewolf/ui/input"
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/ui/radio-group"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "@/registry/werewolf/ui/select"
import { Slider } from "@/registry/werewolf/ui/slider"
import { Switch } from "@/registry/werewolf/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import { Textarea } from "@/registry/werewolf/ui/textarea"
import { Toggle } from "@/registry/werewolf/ui/toggle"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/registry/werewolf/ui/accordion"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/registry/werewolf/ui/alert-dialog"
import { Command, CommandGroup, CommandItem } from "@/registry/werewolf/ui/command"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/registry/werewolf/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/registry/werewolf/ui/dropdown-menu"
import { Field, FieldControl, FieldError, FieldLabel } from "@/registry/werewolf/ui/field"
import { Rating } from "@/registry/werewolf/ui/rating"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/registry/werewolf/ui/sheet"
import { Stepper } from "@/registry/werewolf/ui/stepper"
import { Toaster, toast } from "@/registry/werewolf/ui/toast"
import { Composer } from "@/registry/werewolf/ui/composer"
import { Counter } from "@/registry/werewolf/ui/counter"
import { NumberInput } from "@/registry/werewolf/ui/number-input"
import { TimePicker } from "@/registry/werewolf/ui/time-picker"
import { Tokenizer } from "@/registry/werewolf/ui/tokenizer"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

let host: HTMLDivElement
let root: Root
beforeEach(() => {
  host = document.createElement("div")
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

const bridge = () => (window as Window & { __werewolfAgentBridge?: AgentBridgeApi }).__werewolfAgentBridge

function Form({ onEmail, onAlerts }: { onEmail?: (value: string, source: string | undefined) => void; onAlerts?: (checked: boolean) => void }) {
  const [email, setEmail] = React.useState("")
  return (
    <form>
      <label htmlFor="email">Email</label>
      <Input
        id="email"
        value={email}
        onChange={(event) => {
          onEmail?.(event.currentTarget.value, currentAgentRequest()?.source)
          setEmail(event.currentTarget.value)
        }}
      />
      <Input aria-label="Password" type="password" showPasswordToggle defaultValue="hunter2" />
      <Input aria-label="Card number" autoComplete="cc-number" />
      <div data-agent-sensitive>
        <Input aria-label="Secret note" />
      </div>
      <Textarea aria-label="Message" defaultValue="Hello" />
      <Switch aria-label="Email alerts" onCheckedChange={onAlerts} />
      <Checkbox aria-label="Accept terms" disabled />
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
        <TabsContent value="billing">Billing settings</TabsContent>
      </Tabs>
      <Switch aria-label="Email alerts" />
    </form>
  )
}

describe("AgentBridge", () => {
  test("without a provider nothing registers and nothing is published", () => {
    act(() => root.render(<Form />))
    expect(bridge()).toBeUndefined()
  })

  test("snapshot lists the components in page order with their state, and leaves sensitive fields out", () => {
    act(() => root.render(<AgentBridge><Form /></AgentBridge>))
    const entries = bridge()!.snapshot()
    expect(entries.map((entry) => [entry.name, entry.kind])).toEqual([
      ["Email", "input"],
      ["Message", "textarea"],
      ["Email alerts", "switch"],
      ["Accept terms", "checkbox"],
      ["Plan", "radiogroup"],
      ["Settings", "tabs"],
      ["Email alerts (2)", "switch"],
    ])
    const byName = Object.fromEntries(entries.map((entry) => [entry.name, entry]))
    expect(byName.Email.state).toMatchObject({ value: "", type: "text", invalid: false })
    expect(byName.Email.actions).toEqual(["setValue", "clear"])
    expect(byName.Message.state).toMatchObject({ value: "Hello" })
    expect(byName["Email alerts"].state).toEqual({ checked: false })
    expect(byName["Accept terms"].disabled).toBe(true)
    expect(byName.Plan.state).toEqual({
      value: "free",
      options: [
        { value: "free", label: "Free", disabled: false },
        { value: "pro", label: "Pro", disabled: false },
        { value: "team", label: "Team", disabled: true },
      ],
    })
    expect(byName.Settings.state).toMatchObject({ value: "general" })
  })

  test("without allow the bridge is read-only", async () => {
    const onRequest = vi.fn()
    act(() => root.render(<AgentBridge onRequest={onRequest}><Form /></AgentBridge>))
    const result = await act(() => bridge()!.invoke("Email", "setValue", { value: "a@b.co" }))
    expect(result).toMatchObject({ ok: false, reason: "read-only" })
    expect((host.querySelector("#email") as HTMLInputElement).value).toBe("")
    expect(onRequest).toHaveBeenCalledTimes(1)
  })

  test("invoke runs through the component's own change handler and reports the new state", async () => {
    const emails: [string, string | undefined][] = []
    const alerts: boolean[] = []
    const requests: AgentRequest[] = []
    act(() =>
      root.render(
        <AgentBridge allow={() => true} onRequest={(request) => requests.push(request)}>
          <Form onEmail={(value, source) => emails.push([value, source])} onAlerts={(checked) => alerts.push(checked)} />
        </AgentBridge>
      )
    )
    const api = bridge()!
    expect(await act(() => api.invoke("Email", "setValue", { value: "a@b.co" }))).toMatchObject({ ok: true, entry: { state: { value: "a@b.co" } } })
    expect(emails).toEqual([["a@b.co", "agent"]])
    expect(await act(() => api.invoke("Email alerts", "toggle"))).toMatchObject({ ok: true, entry: { state: { checked: true } } })
    await act(() => api.invoke("Email alerts", "setChecked", { value: true }))
    expect(alerts).toEqual([true])
    expect(await act(() => api.invoke("Plan", "select", { value: "pro" }))).toMatchObject({ ok: true, entry: { state: { value: "pro" } } })
    expect(await act(() => api.invoke("Settings", "select", { value: "billing" }))).toMatchObject({ ok: true, entry: { state: { value: "billing" } } })
    expect(host.textContent).toContain("Billing settings")
    expect(requests.map((request) => request.source)).toEqual(["agent", "agent", "agent", "agent", "agent"])
  })

  test("refused, unknown and disabled requests change nothing", async () => {
    act(() => root.render(<AgentBridge allow={(request) => request.name !== "Email alerts"}><Form /></AgentBridge>))
    const api = bridge()!
    expect(await act(() => api.invoke("Email alerts", "toggle"))).toMatchObject({ ok: false, reason: "refused" })
    expect(api.snapshot().find((entry) => entry.name === "Email alerts")!.state).toEqual({ checked: false })
    expect(await act(() => api.invoke("Nope", "toggle"))).toMatchObject({ ok: false, reason: "not-found" })
    expect(await act(() => api.invoke("Message", "toggle"))).toMatchObject({ ok: false, reason: "unknown-action" })
    expect(await act(() => api.invoke("Accept terms", "toggle"))).toMatchObject({ ok: false, reason: "disabled" })
    expect(await act(() => api.invoke("Plan", "select", { value: "team" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Password", "setValue", { value: "x" }))).toMatchObject({ ok: false, reason: "not-found" })
  })

  test("useAgentBridge gives an in-app assistant the same API, and expose false keeps it off window", () => {
    let api: AgentBridgeApi | null = null
    function Assistant() {
      api = useAgentBridge()
      return null
    }
    act(() => root.render(<AgentBridge expose={false}><Assistant /><Form /></AgentBridge>))
    expect(bridge()).toBeUndefined()
    expect(api!.snapshot().length).toBeGreaterThan(0)
  })

  test("accessibleName and isSensitiveElement", () => {
    host.innerHTML = '<span id="n">Full name</span><input id="a" aria-labelledby="n"><input id="b" placeholder="Search"><input id="c" type="password"><input id="d" autocomplete="one-time-code">'
    const field = (id: string) => host.querySelector<HTMLInputElement>(`#${id}`)!
    expect(accessibleName(field("a"))).toBe("Full name")
    expect(accessibleName(field("b"))).toBe("Search")
    expect(isSensitiveElement(field("b"))).toBe(false)
    expect(isSensitiveElement(field("c"))).toBe(true)
    expect(isSensitiveElement(field("d"))).toBe(true)
  })
})

describe("AgentBridge Select", () => {
  test("snapshot lists options even while closed, and select updates uncontrolled state, hidden select and currentAgentRequest", async () => {
    const changes: [string, AgentRequest | null][] = []
    const formChanges: string[] = []
    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <form onChange={(event) => formChanges.push((event.target as unknown as HTMLSelectElement).value)}>
            <label htmlFor="role">Role</label>
            <Select
              name="role"
              required
              onValueChange={(next) => changes.push([next, currentAgentRequest()])}
            >
              <SelectTrigger id="role" invalid>
                <SelectValue placeholder="Choose a role" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>Access</SelectLabel>
                  <SelectItem value="viewer">Viewer</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                </SelectGroup>
                <SelectSeparator />
                <SelectItem value="owner" disabled>
                  Owner
                </SelectItem>
              </SelectContent>
            </Select>
          </form>
        </AgentBridge>
      )
    )

    const api = bridge()!
    expect(document.querySelector('[role="listbox"]')).toBeNull()
    expect(api.snapshot()).toEqual([
      {
        name: "Role",
        kind: "select",
        state: {
          value: null,
          placeholder: "Choose a role",
          invalid: true,
          required: true,
          options: [
            { value: "viewer", label: "Viewer", disabled: false },
            { value: "editor", label: "Editor", disabled: false },
            { value: "owner", label: "Owner", disabled: true },
          ],
        },
        actions: ["select"],
        disabled: false,
      },
    ])

    const res = await act(() => api.invoke("Role", "select", { value: "editor" }))
    expect(res).toMatchObject({ ok: true, entry: { state: { value: "editor", placeholder: "Choose a role" } } })
    expect(changes).toHaveLength(1)
    expect(changes[0][0]).toBe("editor")
    expect(changes[0][1]).toMatchObject({ name: "Role", action: "select", kind: "select", source: "agent" })
    expect(host.querySelector('[data-slot="select-trigger"]')?.textContent).toContain("Editor")
    const hiddenSelect = host.querySelector('select[name="role"]') as HTMLSelectElement
    expect(hiddenSelect.value).toBe("editor")
    expect(formChanges).toEqual(["editor"])

    expect(await act(() => api.invoke("Role", "select", { value: "owner" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Role", "select", { value: "missing" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(changes).toHaveLength(1)
  })

  test("controlled and disabled Select respect parent state and disabled guard", async () => {
    const onRejected = vi.fn()
    function ControlledSelect() {
      const [value, setValue] = React.useState<string | undefined>("viewer")
      return (
        <>
          <Select
            value={value}
            onValueChange={(next) => {
              if (next === "admin") onRejected(next)
              else setValue(next)
            }}
          >
            <SelectTrigger aria-label="Tier">
              <SelectValue placeholder="Pick tier" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="viewer">Viewer</SelectItem>
              <SelectItem value="pro">Pro</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
          <Select disabled defaultValue="viewer">
            <SelectTrigger aria-label="Locked tier">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="viewer">Viewer</SelectItem>
            </SelectContent>
          </Select>
        </>
      )
    }

    act(() => root.render(<AgentBridge allow={() => true}><ControlledSelect /></AgentBridge>))
    const api = bridge()!
    expect(await act(() => api.invoke("Tier", "select", { value: "pro" }))).toMatchObject({ ok: true, entry: { state: { value: "pro" } } })
    expect(await act(() => api.invoke("Tier", "select", { value: "admin" }))).toMatchObject({ ok: true, entry: { state: { value: "pro" } } })
    expect(onRejected).toHaveBeenCalledWith("admin")
    expect(api.snapshot().find((entry) => entry.name === "Locked tier")?.disabled).toBe(true)
    expect(await act(() => api.invoke("Locked tier", "select", { value: "viewer" }))).toMatchObject({ ok: false, reason: "disabled" })
  })
})

describe("AgentBridge Slider", () => {
  test("single-thumb Slider supports setValue, stepUp, stepDown and fires both change and commit with currentAgentRequest", async () => {
    const events: [string, number[], string | undefined][] = []
    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <Slider
            aria-label="Volume"
            defaultValue={[60]}
            min={0}
            max={100}
            step={5}
            onValueChange={(v) => events.push(["change", v, currentAgentRequest()?.source])}
            onValueCommit={(v) => events.push(["commit", v, currentAgentRequest()?.source])}
          />
        </AgentBridge>
      )
    )

    const api = bridge()!
    expect(api.snapshot()).toEqual([
      {
        name: "Volume",
        kind: "slider",
        state: { value: [60], min: 0, max: 100, step: 5, orientation: "horizontal" },
        actions: ["setValue", "stepUp", "stepDown"],
        disabled: false,
      },
    ])

    expect(await act(() => api.invoke("Volume", "setValue", { value: 73 }))).toMatchObject({
      ok: true,
      entry: { state: { value: [75] } },
    })
    expect(host.querySelector('[role="slider"]')?.getAttribute("aria-valuenow")).toBe("75")
    expect(await act(() => api.invoke("Volume", "stepUp"))).toMatchObject({ ok: true, entry: { state: { value: [80] } } })
    expect(await act(() => api.invoke("Volume", "stepDown"))).toMatchObject({ ok: true, entry: { state: { value: [75] } } })
    expect(await act(() => api.invoke("Volume", "setValue", { value: [200] }))).toMatchObject({ ok: true, entry: { state: { value: [100] } } })
    expect(await act(() => api.invoke("Volume", "setValue", { value: "bad" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Volume", "setValue", { value: [10, 20] }))).toMatchObject({ ok: false, reason: "failed" })

    expect(events).toEqual([
      ["change", [75], "agent"],
      ["commit", [75], "agent"],
      ["change", [80], "agent"],
      ["commit", [80], "agent"],
      ["change", [75], "agent"],
      ["commit", [75], "agent"],
      ["change", [100], "agent"],
      ["commit", [100], "agent"],
    ])
  })

  test("range, controlled and disabled Sliders work cleanly", async () => {
    function RangeAndControlled() {
      const [controlled, setControlled] = React.useState([25])
      return (
        <>
          <span id="price-label">Price</span>
          <Slider
            aria-labelledby="price-label"
            thumbLabels={["Minimum price", "Maximum price"]}
            defaultValue={[20, 80]}
            min={0}
            max={100}
            step={10}
          />
          <Slider
            aria-label="Controlled"
            value={controlled}
            onValueChange={setControlled}
            orientation="vertical"
          />
          <Slider aria-label="Locked slider" defaultValue={[30]} disabled />
        </>
      )
    }

    act(() => root.render(<AgentBridge allow={() => true}><RangeAndControlled /></AgentBridge>))
    const api = bridge()!
    expect(api.snapshot().map((entry) => [entry.name, entry.kind, entry.disabled])).toEqual([
      ["Price", "slider", false],
      ["Controlled", "slider", false],
      ["Locked slider", "slider", true],
    ])

    expect(await act(() => api.invoke("Price", "setValue", { value: [30, 70] }))).toMatchObject({
      ok: true,
      entry: { state: { value: [30, 70], step: 10 } },
    })
    expect(await act(() => api.invoke("Price", "stepUp", { value: 0 }))).toMatchObject({
      ok: true,
      entry: { state: { value: [40, 70] } },
    })
    expect(await act(() => api.invoke("Price", "stepDown", { value: 1 }))).toMatchObject({
      ok: true,
      entry: { state: { value: [40, 60] } },
    })
    expect(await act(() => api.invoke("Price", "setValue", { value: 50 }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Price", "stepUp", { value: 3 }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Controlled", "setValue", { value: 42 }))).toMatchObject({
      ok: true,
      entry: { state: { value: [42], orientation: "vertical" } },
    })
    expect(await act(() => api.invoke("Locked slider", "setValue", { value: 50 }))).toMatchObject({
      ok: false,
      reason: "disabled",
    })
  })
})

describe("AgentBridge Combobox", () => {
  test("registers once as combobox, lists options, selects and clears via onValueChange with currentAgentRequest", async () => {
    const changes: [string, string | undefined][] = []
    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <form>
            <label htmlFor="fruit">Fruit</label>
            <Combobox
              id="fruit"
              name="fruit"
              placeholder="Pick a fruit"
              emptyText="No fruit found."
              invalid
              onValueChange={(next) => changes.push([next, currentAgentRequest()?.source])}
            >
              <ComboboxItem value="apricot">Apricot</ComboboxItem>
              <ComboboxItem value="banana" disabled>
                Banana
              </ComboboxItem>
              <ComboboxGroup heading="Citrus">
                <ComboboxItem value="lemon">Lemon</ComboboxItem>
              </ComboboxGroup>
            </Combobox>
          </form>
        </AgentBridge>
      )
    )

    const api = bridge()!
    const snap = api.snapshot()
    // The raw <input role="combobox"> must not also register as kind "input".
    expect(snap).toEqual([
      {
        name: "Fruit",
        kind: "combobox",
        state: {
          value: null,
          placeholder: "Pick a fruit",
          invalid: true,
          options: [
            { value: "apricot", label: "Apricot", disabled: false },
            { value: "banana", label: "Banana", disabled: true },
            { value: "lemon", label: "Lemon", disabled: false },
          ],
        },
        actions: ["select", "clear"],
        disabled: false,
      },
    ])

    expect(await act(() => api.invoke("Fruit", "select", { value: "lemon" }))).toMatchObject({
      ok: true,
      entry: { state: { value: "lemon" } },
    })
    expect((host.querySelector("#fruit") as HTMLInputElement).value).toBe("Lemon")
    expect((host.querySelector('input[type="hidden"][name="fruit"]') as HTMLInputElement).value).toBe("lemon")

    expect(await act(() => api.invoke("Fruit", "clear"))).toMatchObject({
      ok: true,
      entry: { state: { value: null } },
    })
    expect((host.querySelector("#fruit") as HTMLInputElement).value).toBe("")
    expect(changes).toEqual([
      ["lemon", "agent"],
      ["", "agent"],
    ])

    expect(await act(() => api.invoke("Fruit", "select", { value: "banana" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Fruit", "select", { value: "pear" }))).toMatchObject({ ok: false, reason: "failed" })
  })

  test("controlled, readOnly and disabled Combobox handle actions properly", async () => {
    function ControlledCombobox() {
      const [val, setVal] = React.useState("")
      return (
        <>
          <Combobox aria-label="Status" value={val} onValueChange={setVal} emptyText="None">
            <ComboboxItem value="open">Open</ComboboxItem>
            <ComboboxItem value="closed">Closed</ComboboxItem>
          </Combobox>
          <Combobox aria-label="Readonly status" defaultValue="open" readOnly emptyText="None">
            <ComboboxItem value="open">Open</ComboboxItem>
            <ComboboxItem value="closed">Closed</ComboboxItem>
          </Combobox>
          <Combobox aria-label="Disabled status" disabled emptyText="None">
            <ComboboxItem value="open">Open</ComboboxItem>
          </Combobox>
        </>
      )
    }

    act(() => root.render(<AgentBridge allow={() => true}><ControlledCombobox /></AgentBridge>))
    const api = bridge()!
    expect(await act(() => api.invoke("Status", "select", { value: "closed" }))).toMatchObject({
      ok: true,
      entry: { state: { value: "closed" } },
    })
    expect(await act(() => api.invoke("Readonly status", "select", { value: "closed" }))).toMatchObject({
      ok: false,
      reason: "failed",
    })
    expect(await act(() => api.invoke("Readonly status", "clear"))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Disabled status", "select", { value: "open" }))).toMatchObject({
      ok: false,
      reason: "disabled",
    })
  })
})

describe("AgentBridge DatePicker", () => {
  test("single mode parses local calendar date without UTC shift, validates bounds/disabled, and clears", async () => {
    const changes: [Date | undefined, string | undefined][] = []
    const min = new Date(2030, 2, 10)
    const max = new Date(2030, 2, 20)
    const isSunday = (d: Date) => d.getDay() === 0

    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <label htmlFor="start-date">Start date</label>
          <DatePicker
            id="start-date"
            placeholder="Select start"
            minDate={min}
            maxDate={max}
            disabled={isSunday}
            aria-invalid
            onValueChange={(next) => changes.push([next, currentAgentRequest()?.source])}
          />
        </AgentBridge>
      )
    )

    const api = bridge()!
    expect(api.snapshot()).toEqual([
      {
        name: "Start date",
        kind: "datepicker",
        state: {
          mode: "single",
          value: null,
          placeholder: "Select start",
          invalid: true,
        },
        actions: ["setValue", "clear"],
        disabled: false,
      },
    ])

    // Thursday inside [Mar 10, Mar 20], so the Sunday matcher leaves it enabled.
    expect(await act(() => api.invoke("Start date", "setValue", { value: "2030-03-14" }))).toMatchObject({
      ok: true,
      entry: { state: { mode: "single", value: "2030-03-14" } },
    })
    const picked = changes[0][0]!
    expect([picked.getFullYear(), picked.getMonth(), picked.getDate(), picked.getHours()]).toEqual([2030, 2, 14, 0])
    expect(changes[0][1]).toBe("agent")
    expect(host.querySelector('[data-slot="date-picker-trigger"]')?.textContent).toContain("March 14th, 2030")

    // Disallowed dates: before minDate, after maxDate, matcher-disabled Sunday (2030-03-17), and invalid calendar input.
    expect(await act(() => api.invoke("Start date", "setValue", { value: "2030-03-09" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Start date", "setValue", { value: "2030-03-21" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Start date", "setValue", { value: "2030-03-17" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Start date", "setValue", { value: "2030-02-30" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Start date", "setValue", { value: "not-a-date" }))).toMatchObject({ ok: false, reason: "failed" })

    expect(await act(() => api.invoke("Start date", "clear"))).toMatchObject({
      ok: true,
      entry: { state: { mode: "single", value: null } },
    })
    expect(changes[1]).toEqual([undefined, "agent"])
    expect(host.querySelector('[data-slot="date-picker-trigger"]')?.textContent).toBe("Select start")
  })

  test("range, controlled and disabled DatePickers work as expected", async () => {
    const blockedDay = new Date(2026, 10, 8)
    const rangeChanges: (DateRange | undefined)[] = []

    function ControlledRange() {
      const [range, setRange] = React.useState<DateRange | undefined>(undefined)
      return (
        <>
          <DatePicker
            aria-label="Trip dates"
            mode="range"
            value={range}
            disabled={(d) => d.getFullYear() === 2026 && d.getMonth() === 10 && d.getDate() === blockedDay.getDate()}
            onValueChange={(next) => {
              rangeChanges.push(next)
              setRange(next)
            }}
          />
          <DatePicker aria-label="Locked date" disabled />
        </>
      )
    }

    act(() => root.render(<AgentBridge allow={() => true}><ControlledRange /></AgentBridge>))
    const api = bridge()!
    expect(api.snapshot()).toEqual([
      {
        name: "Trip dates",
        kind: "datepicker",
        state: { mode: "range", value: null, placeholder: "Pick a date", invalid: false },
        actions: ["setValue", "clear"],
        disabled: false,
      },
      {
        name: "Locked date",
        kind: "datepicker",
        state: { mode: "single", value: null, placeholder: "Pick a date", invalid: false },
        actions: ["setValue", "clear"],
        disabled: true,
      },
    ])

    expect(
      await act(() => api.invoke("Trip dates", "setValue", { value: { from: "2026-11-10", to: "2026-11-15" } }))
    ).toMatchObject({
      ok: true,
      entry: { state: { mode: "range", value: { from: "2026-11-10", to: "2026-11-15" } } },
    })
    expect(rangeChanges[0]).toEqual({ from: new Date(2026, 10, 10), to: new Date(2026, 10, 15) })

    // Range spanning a disabled day, inverted range, and malformed range object all fail cleanly.
    expect(
      await act(() => api.invoke("Trip dates", "setValue", { value: { from: "2026-11-05", to: "2026-11-10" } }))
    ).toMatchObject({ ok: false, reason: "failed" })
    expect(
      await act(() => api.invoke("Trip dates", "setValue", { value: { from: "2026-11-15", to: "2026-11-10" } }))
    ).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Trip dates", "setValue", { value: "2026-11-10" }))).toMatchObject({
      ok: false,
      reason: "failed",
    })

    expect(await act(() => api.invoke("Trip dates", "clear"))).toMatchObject({
      ok: true,
      entry: { state: { mode: "range", value: null } },
    })
    expect(await act(() => api.invoke("Locked date", "setValue", { value: "2026-11-10" }))).toMatchObject({
      ok: false,
      reason: "disabled",
    })
  })

  test("data-agent-sensitive excludes Select, Slider, Combobox and DatePicker", () => {
    act(() =>
      root.render(
        <AgentBridge>
          <div data-agent-sensitive>
            <Select>
              <SelectTrigger aria-label="Hidden select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="a">A</SelectItem>
              </SelectContent>
            </Select>
            <Slider aria-label="Hidden slider" defaultValue={[10]} />
            <Combobox aria-label="Hidden combobox" emptyText="None">
              <ComboboxItem value="a">A</ComboboxItem>
            </Combobox>
            <DatePicker aria-label="Hidden date" />
          </div>
        </AgentBridge>
      )
    )
    expect(bridge()!.snapshot()).toEqual([])
  })
})

describe("AgentBridge Button", () => {
  function Actions({ onSubmit, onDelete, onPreview }: { onSubmit?: () => void; onDelete?: () => void; onPreview?: (source: string | undefined) => void }) {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit?.()
        }}
      >
        <Input aria-label="Name" defaultValue="Ana" />
        <Button onClick={() => onPreview?.(currentAgentRequest()?.source)}>Preview</Button>
        <Button type="submit">Save</Button>
        <Button variant="destructive" onClick={onDelete}>
          Delete
        </Button>
        <Button loading>Publish</Button>
        <Button iconOnly aria-label="Close" variant="ghost" />
        <div data-agent-sensitive>
          <Button>Pay now</Button>
        </div>
        <div aria-hidden="true">
          <Button>Hidden</Button>
        </div>
      </form>
    )
  }

  test("snapshot lists Buttons in page order with their type and risk, and leaves sensitive and hidden ones out", () => {
    act(() => root.render(<AgentBridge><Actions /></AgentBridge>))
    const entries = bridge()!.snapshot()
    expect(entries.map((entry) => [entry.name, entry.kind])).toEqual([
      ["Name", "input"],
      ["Preview", "button"],
      ["Save", "button"],
      ["Delete", "button"],
      ["Publish", "button"],
      ["Close", "button"],
    ])
    const byName = Object.fromEntries(entries.map((entry) => [entry.name, entry]))
    expect(byName.Preview).toMatchObject({ state: { type: "button", variant: "solid" }, actions: ["press"], disabled: false })
    expect(byName.Preview.state).not.toHaveProperty("risk")
    expect(byName.Save.state).toMatchObject({ type: "submit", risk: "submit" })
    expect(byName.Delete.state).toMatchObject({ risk: "destructive" })
    expect(byName.Publish).toMatchObject({ state: { busy: true }, disabled: true })
  })

  test("press runs the Button's own handler and passes its risk to allow", async () => {
    const previews: (string | undefined)[] = []
    const onSubmit = vi.fn()
    const onDelete = vi.fn()
    const requests: AgentRequest[] = []
    act(() =>
      root.render(
        <AgentBridge
          allow={(request) => {
            requests.push(request)
            return request.risk !== "destructive"
          }}
        >
          <Actions onSubmit={onSubmit} onDelete={onDelete} onPreview={(source) => previews.push(source)} />
        </AgentBridge>
      )
    )
    const api = bridge()!
    expect(await act(() => api.invoke("Preview", "press"))).toMatchObject({ ok: true, entry: { name: "Preview", kind: "button" } })
    expect(previews).toEqual(["agent"])
    expect(await act(() => api.invoke("Save", "press"))).toMatchObject({ ok: true })
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(await act(() => api.invoke("Delete", "press"))).toMatchObject({ ok: false, reason: "refused" })
    expect(onDelete).not.toHaveBeenCalled()
    expect(await act(() => api.invoke("Publish", "press"))).toMatchObject({ ok: false, reason: "disabled" })
    expect(await act(() => api.invoke("Pay now", "press"))).toMatchObject({ ok: false, reason: "not-found" })
    expect(requests.map((request) => [request.name, request.risk])).toEqual([
      ["Preview", undefined],
      ["Save", "submit"],
      ["Delete", "destructive"],
    ])
  })

  test("without a provider Buttons are not published", () => {
    act(() => root.render(<Actions />))
    expect(bridge()).toBeUndefined()
  })
})

describe("AgentBridge Toggle and ToggleGroup", () => {
  function Editor({ onBold }: { onBold?: (pressed: boolean) => void }) {
    return (
      <div>
        <Toggle aria-label="Bold" onPressedChange={onBold} />
        <ToggleGroup type="single" aria-label="Align" defaultValue="left">
          <ToggleGroupItem value="left" aria-label="Left" />
          <ToggleGroupItem value="center" aria-label="Center" />
          <ToggleGroupItem value="right" aria-label="Right" disabled />
        </ToggleGroup>
        <ToggleGroup type="multiple" aria-label="Style" defaultValue={["bold"]}>
          <ToggleGroupItem value="bold" aria-label="Bold text" />
          <ToggleGroupItem value="italic" aria-label="Italic" />
          <ToggleGroupItem value="underline" aria-label="Underline" />
        </ToggleGroup>
      </div>
    )
  }

  test("snapshot reports pressed, and a group's value as one value or a list", () => {
    act(() => root.render(<AgentBridge><Editor /></AgentBridge>))
    const entries = bridge()!.snapshot()
    expect(entries.map((entry) => [entry.name, entry.kind])).toEqual([
      ["Bold", "toggle"],
      ["Align", "togglegroup"],
      ["Style", "togglegroup"],
    ])
    const byName = Object.fromEntries(entries.map((entry) => [entry.name, entry]))
    expect(byName.Bold).toMatchObject({ state: { pressed: false }, actions: ["toggle", "setPressed"] })
    expect(byName.Align.state).toEqual({
      type: "single",
      value: "left",
      options: [
        { value: "left", label: "Left", disabled: false },
        { value: "center", label: "Center", disabled: false },
        { value: "right", label: "Right", disabled: true },
      ],
    })
    expect(byName.Style.state).toMatchObject({ type: "multiple", value: ["bold"] })
    expect(byName.Style.actions).toEqual(["select", "toggle", "setValue"])
  })

  test("actions press the items through the group's own change handling", async () => {
    const bold: boolean[] = []
    act(() => root.render(<AgentBridge allow={() => true}><Editor onBold={(pressed) => bold.push(pressed)} /></AgentBridge>))
    const api = bridge()!
    expect(await act(() => api.invoke("Bold", "toggle"))).toMatchObject({ ok: true, entry: { state: { pressed: true } } })
    await act(() => api.invoke("Bold", "setPressed", { value: true }))
    expect(bold).toEqual([true])

    expect(await act(() => api.invoke("Align", "select", { value: "center" }))).toMatchObject({ ok: true, entry: { state: { value: "center" } } })
    expect(await act(() => api.invoke("Align", "select", { value: "center" }))).toMatchObject({ ok: true, entry: { state: { value: "center" } } })
    expect(await act(() => api.invoke("Align", "setValue", { value: null }))).toMatchObject({ ok: true, entry: { state: { value: null } } })
    expect(await act(() => api.invoke("Align", "select", { value: "right" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Align", "select", { value: "justify" }))).toMatchObject({ ok: false, reason: "failed" })

    expect(await act(() => api.invoke("Style", "setValue", { value: ["italic", "underline"] }))).toMatchObject({
      ok: true,
      entry: { state: { value: ["italic", "underline"] } },
    })
    expect(await act(() => api.invoke("Style", "toggle", { value: "bold" }))).toMatchObject({
      ok: true,
      entry: { state: { value: ["bold", "italic", "underline"] } },
    })
    expect(await act(() => api.invoke("Style", "setValue", { value: "bold" }))).toMatchObject({ ok: false, reason: "failed" })
  })
})

describe("AgentBridge overlays", () => {
  function Page({ open, onOpenChange }: { open: boolean; onOpenChange?: (open: boolean) => void }) {
    return (
      <div>
        <Input aria-label="Search" />
        <Button>New project</Button>
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rename project</DialogTitle>
              <DialogDescription>Pick a short name.</DialogDescription>
            </DialogHeader>
            <Input aria-label="Project name" defaultValue="Atlas" />
            <Button>Save name</Button>
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  test("an open Dialog lists itself and what is inside it, and hides the page behind it", () => {
    act(() => root.render(<AgentBridge><Page open={false} /></AgentBridge>))
    expect(bridge()!.snapshot().map((entry) => [entry.name, entry.kind])).toEqual([
      ["Search", "input"],
      ["New project", "button"],
    ])
    act(() => root.render(<AgentBridge><Page open /></AgentBridge>))
    const entries = bridge()!.snapshot()
    expect(entries.map((entry) => [entry.name, entry.kind])).toEqual([
      ["Rename project", "dialog"],
      ["Project name", "input"],
      ["Save name", "button"],
    ])
    expect(entries[0]).toMatchObject({ state: { open: true, description: "Pick a short name." }, actions: ["close"] })
  })

  test("close presses Escape, so the Dialog's own onOpenChange decides", async () => {
    const changes: boolean[] = []
    function Controlled() {
      const [open, setOpen] = React.useState(true)
      return (
        <Page
          open={open}
          onOpenChange={(next) => {
            changes.push(next)
            setOpen(next)
          }}
        />
      )
    }
    act(() => root.render(<AgentBridge allow={() => true}><Controlled /></AgentBridge>))
    expect(await act(() => bridge()!.invoke("Rename project", "close"))).toMatchObject({ ok: true })
    expect(changes).toEqual([false])
    expect(bridge()!.snapshot().map((entry) => entry.name)).toEqual(["Search", "New project"])
  })

  test("a Button used as a trigger or a close button is listed and pressed like any Button", async () => {
    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">Open settings</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Project settings</DialogTitle>
              <DialogDescription>Change the workspace.</DialogDescription>
              <DialogClose asChild>
                <Button variant="ghost">Done</Button>
              </DialogClose>
            </DialogContent>
          </Dialog>
          <Sheet>
            <SheetTrigger asChild>
              <Button>Open filters</Button>
            </SheetTrigger>
            <SheetContent>
              <SheetTitle>Filters</SheetTitle>
            </SheetContent>
          </Sheet>
        </AgentBridge>
      )
    )
    expect(bridge()!.snapshot().map((entry) => [entry.name, entry.kind])).toEqual([
      ["Open settings", "button"],
      ["Open filters", "button"],
    ])
    expect(await act(() => bridge()!.invoke("Open settings", "press"))).toMatchObject({ ok: true })
    expect(bridge()!.snapshot().map((entry) => [entry.name, entry.kind])).toEqual([
      ["Project settings", "dialog"],
      ["Done", "button"],
    ])
    expect(await act(() => bridge()!.invoke("Done", "press"))).toMatchObject({ ok: true })
    expect(bridge()!.snapshot().map((entry) => entry.name)).toEqual(["Open settings", "Open filters"])
  })

  test("an AlertDialog and a Sheet list their own kind", () => {
    act(() =>
      root.render(
        <AgentBridge>
          <AlertDialog open>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete project?</AlertDialogTitle>
                <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </AgentBridge>
      )
    )
    const alert = bridge()!.snapshot()
    expect(alert[0]).toMatchObject({ name: "Delete project?", kind: "alertdialog", state: { open: true, description: "This cannot be undone." } })
    expect(alert.slice(1).map((entry) => [entry.name, entry.kind])).toEqual([
      ["Cancel", "button"],
      ["Delete", "button"],
    ])
    expect(alert[2].state).toMatchObject({ risk: "destructive" })

    act(() =>
      root.render(
        <AgentBridge>
          <Sheet open>
            <SheetContent side="right">
              <SheetTitle>Filters</SheetTitle>
              <Switch aria-label="Archived" />
            </SheetContent>
          </Sheet>
        </AgentBridge>
      )
    )
    expect(bridge()!.snapshot().map((entry) => [entry.name, entry.kind])).toEqual([
      ["Filters", "sheet"],
      ["Archived", "switch"],
    ])
  })
})

describe("AgentBridge DropdownMenu", () => {
  function Menu({ onRename, onDelete }: { onRename?: () => void; onDelete?: () => void }) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary">Options</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem shortcut="R" onSelect={onRename}>
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem disabled>Move</DropdownMenuItem>
          <DropdownMenuCheckboxItem checked>Pinned</DropdownMenuCheckboxItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>Share</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Copy link</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem destructive onSelect={onDelete}>
            Delete project
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  test("a closed menu lists its trigger once; open lists the items with their risk", async () => {
    act(() => root.render(<AgentBridge allow={() => true}><Menu /></AgentBridge>))
    const api = bridge()!
    expect(api.snapshot().map((entry) => [entry.name, entry.kind, entry.state])).toEqual([["Options", "menu", { open: false }]])
    expect(await act(() => api.invoke("Options", "select", { value: "Rename" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Options", "open"))).toMatchObject({ ok: true })
    const entries = api.snapshot()
    expect(entries.map((entry) => entry.name)).toEqual(["Options"])
    expect(entries[0].state).toEqual({
      open: true,
      items: [
        { label: "Rename", kind: "item", disabled: false },
        { label: "Move", kind: "item", disabled: true },
        { label: "Pinned", kind: "checkbox", disabled: false, checked: true },
        { label: "Share", kind: "item", disabled: false, submenu: true },
        { label: "Delete project", kind: "item", disabled: false, risk: "destructive" },
      ],
    })
    expect(await act(() => api.invoke("Options", "close"))).toMatchObject({ ok: true, entry: { state: { open: false } } })
  })

  test("select presses the item, and a destructive item reaches allow as destructive", async () => {
    const onRename = vi.fn()
    const onDelete = vi.fn()
    const requests: AgentRequest[] = []
    act(() =>
      root.render(
        <AgentBridge
          allow={(request) => {
            requests.push(request)
            return request.risk !== "destructive"
          }}
        >
          <Menu onRename={onRename} onDelete={onDelete} />
        </AgentBridge>
      )
    )
    const api = bridge()!
    await act(() => api.invoke("Options", "open"))
    expect(await act(() => api.invoke("Options", "select", { value: "Rename" }))).toMatchObject({ ok: true, entry: { state: { open: false } } })
    expect(onRename).toHaveBeenCalledTimes(1)
    await act(() => api.invoke("Options", "open"))
    expect(await act(() => api.invoke("Options", "select", { value: "Move" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Options", "select", { value: "Delete project" }))).toMatchObject({ ok: false, reason: "refused" })
    expect(onDelete).not.toHaveBeenCalled()
    expect(requests.map((request) => [request.action, request.risk])).toEqual([
      ["open", undefined],
      ["select", undefined],
      ["open", undefined],
      ["select", undefined],
      ["select", "destructive"],
    ])
  })
})

describe("AgentBridge read-only feedback", () => {
  test("a Toast is listed while it shows, with no actions", async () => {
    await act(async () => root.render(<AgentBridge><Toaster /></AgentBridge>))
    expect(bridge()!.snapshot()).toEqual([])
    await act(async () => {
      toast({ variant: "success", title: "Changes saved", description: "Your profile is up to date." })
    })
    const entry = bridge()!.snapshot().find((item) => item.kind === "toast")
    expect(entry).toMatchObject({
      name: "Changes saved",
      actions: [],
      state: { variant: "success", title: "Changes saved", description: "Your profile is up to date." },
    })
  })

  test("an invalid field carries its error text", () => {
    act(() =>
      root.render(
        <AgentBridge>
          <Field invalid>
            <FieldLabel>Email</FieldLabel>
            <FieldControl>
              <Input type="email" defaultValue="ana@" />
            </FieldControl>
            <FieldError>Enter a full email address.</FieldError>
          </Field>
        </AgentBridge>
      )
    )
    expect(bridge()!.snapshot()[0]).toMatchObject({ name: "Email", state: { invalid: true, error: "Enter a full email address." } })
  })
})

describe("AgentBridge Stepper, Rating, Accordion and Command", () => {
  test("Stepper reports each step's status and goes back to a completed step", async () => {
    const selected: number[] = []
    const steps = [
      { id: "account", label: "Account" },
      { id: "billing", label: "Billing" },
      { id: "review", label: "Review" },
    ]
    function Checkout() {
      const [current, setCurrent] = React.useState(1)
      return (
        <Stepper
          aria-label="Checkout"
          steps={steps}
          current={current}
          onStepSelect={(index) => {
            selected.push(index)
            setCurrent(index)
          }}
        />
      )
    }
    act(() => root.render(<AgentBridge allow={() => true}><Checkout /></AgentBridge>))
    const api = bridge()!
    const stepper = api.snapshot().find((entry) => entry.kind === "stepper")!
    expect(stepper).toMatchObject({
      name: "Checkout",
      actions: ["select"],
      state: {
        current: 1,
        steps: [
          { label: "Account", status: "completed" },
          { label: "Billing", status: "current" },
          { label: "Review", status: "upcoming" },
        ],
      },
    })
    expect(api.snapshot().filter((entry) => entry.kind === "button")).toEqual([])
    expect(await act(() => api.invoke("Checkout", "select", { value: "Review" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Checkout", "select", { value: "Account" }))).toMatchObject({ ok: true, entry: { state: { current: 0 } } })
    expect(selected).toEqual([0])
  })

  test("Rating sets a value through its own change handler, and a read-only Rating has no actions", async () => {
    const values: number[] = []
    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <Rating aria-label="Your rating" defaultValue={2} onValueChange={(value) => values.push(value)} />
          <Rating value={4} readOnly />
        </AgentBridge>
      )
    )
    const api = bridge()!
    const byName = Object.fromEntries(api.snapshot().map((entry) => [entry.name, entry]))
    expect(byName["Your rating"]).toMatchObject({ kind: "rating", state: { value: 2, max: 5, step: 1 }, actions: ["setValue"] })
    const average = api.snapshot().filter((entry) => entry.kind === "rating")[1]
    expect(average).toMatchObject({ state: { value: 4, readOnly: true }, actions: [] })
    expect(await act(() => api.invoke("Your rating", "setValue", { value: 4 }))).toMatchObject({ ok: true, entry: { state: { value: 4 } } })
    expect(values).toEqual([4])
    expect(await act(() => api.invoke("Your rating", "setValue", { value: 3.5 }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke(average.name, "setValue", { value: 1 }))).toMatchObject({ ok: false, reason: "unknown-action" })
  })

  test("Accordion reports open sections and opens one by value or label", async () => {
    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <Accordion aria-label="FAQ" defaultValue="billing">
            <AccordionItem value="billing">
              <AccordionTrigger>Billing</AccordionTrigger>
              <AccordionContent>
                <Switch aria-label="Paper invoices" />
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="security">
              <AccordionTrigger>Security</AccordionTrigger>
              <AccordionContent>Two-step sign-in</AccordionContent>
            </AccordionItem>
          </Accordion>
        </AgentBridge>
      )
    )
    const api = bridge()!
    const accordion = api.snapshot().find((entry) => entry.kind === "accordion")!
    expect(accordion).toMatchObject({
      name: "FAQ",
      actions: ["expand", "collapse", "toggle"],
      state: {
        type: "single",
        value: "billing",
        items: [
          { value: "billing", label: "Billing", open: true, disabled: false },
          { value: "security", label: "Security", open: false, disabled: false },
        ],
      },
    })
    expect(api.snapshot().map((entry) => entry.kind)).toEqual(["accordion", "switch"])
    expect(await act(() => api.invoke("FAQ", "expand", { value: "Security" }))).toMatchObject({ ok: true, entry: { state: { value: "security" } } })
    expect(await act(() => api.invoke("FAQ", "collapse", { value: "security" }))).toMatchObject({ ok: true, entry: { state: { value: null } } })
    expect(await act(() => api.invoke("FAQ", "expand", { value: "Pricing" }))).toMatchObject({ ok: false, reason: "failed" })
  })

  test("Command searches, lists what matches and selects an option", async () => {
    const picked: string[] = []
    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <Command label="Find an action">
            <CommandGroup heading="Workspace">
              <CommandItem value="create" onSelect={(value) => picked.push(value)}>
                Create project
              </CommandItem>
              <CommandItem value="remove" disabled>
                Remove project
              </CommandItem>
              <CommandItem value="theme" onSelect={(value) => picked.push(value)}>
                Change theme
              </CommandItem>
            </CommandGroup>
          </Command>
        </AgentBridge>
      )
    )
    const api = bridge()!
    expect(api.snapshot()[0]).toMatchObject({ name: "Find an action", kind: "command", actions: ["search", "select"] })
    expect(await act(() => api.invoke("Find an action", "search", { value: "theme" }))).toMatchObject({
      ok: true,
      entry: { state: { search: "theme", options: [{ value: "theme", label: "Change theme", disabled: false }] } },
    })
    expect(await act(() => api.invoke("Find an action", "select", { value: "create" }))).toMatchObject({ ok: true })
    expect(picked).toEqual(["create"])
    expect(await act(() => api.invoke("Find an action", "select", { value: "remove" }))).toMatchObject({ ok: false, reason: "failed" })
  })
})

describe("AgentBridge number, time and text entry", () => {
  test("NumberInput sets, steps and clears through its own commit, and its step Buttons are part of it", async () => {
    const changes: (number | null)[] = []
    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <NumberInput aria-label="Seats" defaultValue={4} min={1} max={10} step={1} onValueChange={(value) => changes.push(value)} />
        </AgentBridge>
      )
    )
    const api = bridge()!
    expect(api.snapshot()).toEqual([
      expect.objectContaining({
        name: "Seats",
        kind: "numberinput",
        state: { value: 4, min: 1, max: 10, step: 1, invalid: false, required: false },
        actions: ["setValue", "stepUp", "stepDown", "clear"],
      }),
    ])
    expect(await act(() => api.invoke("Seats", "setValue", { value: "7" }))).toMatchObject({ ok: true, entry: { state: { value: 7 } } })
    expect(await act(() => api.invoke("Seats", "setValue", { value: 40 }))).toMatchObject({ ok: true, entry: { state: { value: 10 } } })
    expect(await act(() => api.invoke("Seats", "stepDown"))).toMatchObject({ ok: true, entry: { state: { value: 9 } } })
    expect(await act(() => api.invoke("Seats", "clear"))).toMatchObject({ ok: true, entry: { state: { value: null } } })
    expect(await act(() => api.invoke("Seats", "stepUp"))).toMatchObject({ ok: true, entry: { state: { value: 1 } } })
    expect(await act(() => api.invoke("Seats", "setValue", { value: "many" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(changes).toEqual([7, 10, 9, null, 1])
    expect((host.querySelector('[data-slot="number-input-input"]') as HTMLInputElement).value).toBe("1")
  })

  test("a read-only NumberInput has no actions and a disabled one refuses", async () => {
    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <NumberInput aria-label="Fixed" defaultValue={2} readOnly />
          <NumberInput aria-label="Off" defaultValue={2} disabled />
        </AgentBridge>
      )
    )
    const api = bridge()!
    expect(api.snapshot().map((entry) => [entry.name, entry.actions, entry.disabled])).toEqual([
      ["Fixed", [], false],
      ["Off", ["setValue", "stepUp", "stepDown", "clear"], true],
    ])
    expect(await act(() => api.invoke("Off", "stepUp"))).toMatchObject({ ok: false, reason: "disabled" })
  })

  test("Counter sets and steps within its range, and needs a number", async () => {
    const changes: number[] = []
    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <Counter aria-label="Guests" defaultValue={2} max={6} onValueChange={(value) => changes.push(value)} />
        </AgentBridge>
      )
    )
    const api = bridge()!
    expect(api.snapshot()).toEqual([
      expect.objectContaining({
        name: "Guests",
        kind: "counter",
        state: { value: 2, min: 0, max: 6, step: 1, invalid: false, required: false },
        actions: ["setValue", "stepUp", "stepDown"],
      }),
    ])
    expect(await act(() => api.invoke("Guests", "stepUp"))).toMatchObject({ ok: true, entry: { state: { value: 3 } } })
    expect(await act(() => api.invoke("Guests", "setValue", { value: 9 }))).toMatchObject({ ok: true, entry: { state: { value: 6 } } })
    expect(await act(() => api.invoke("Guests", "setValue", { value: null }))).toMatchObject({ ok: false, reason: "failed" })
    expect(changes).toEqual([3, 6])
  })

  test("TimePicker takes a time on its minute step", async () => {
    const changes: string[] = []
    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <TimePicker aria-label="Start time" minuteStep={15} onValueChange={(value) => changes.push(value)} />
        </AgentBridge>
      )
    )
    const api = bridge()!
    expect(api.snapshot()).toEqual([
      expect.objectContaining({ name: "Start time", kind: "timepicker", state: { value: null, minuteStep: 15 }, actions: ["setValue"] }),
    ])
    expect(await act(() => api.invoke("Start time", "setValue", { value: "09:30" }))).toMatchObject({ ok: true, entry: { state: { value: "09:30" } } })
    expect(await act(() => api.invoke("Start time", "setValue", { value: "09:20" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Start time", "setValue", { value: "25:00" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(changes).toEqual(["09:30"])
    expect(host.querySelector('[data-slot="time-picker-trigger"]')!.textContent).toContain("09:30")
  })

  test("Composer types like a person, and its Send Button is listed as a submit", async () => {
    const sent: string[] = []
    const typed: string[] = []
    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <Composer label="Message" onValueChange={(value) => typed.push(value)} onSubmit={(value) => sent.push(value)} />
        </AgentBridge>
      )
    )
    const api = bridge()!
    expect(api.snapshot().map((entry) => [entry.name, entry.kind])).toEqual([
      ["Message", "composer"],
      ["Send", "button"],
    ])
    expect(api.snapshot()[0]).toMatchObject({ state: { value: "", canSend: false }, actions: ["setValue", "clear"] })
    expect(await act(() => api.invoke("Message", "setValue", { value: "Ship it" }))).toMatchObject({
      ok: true,
      entry: { state: { value: "Ship it", canSend: true } },
    })
    expect(typed).toEqual(["Ship it"])
    expect(api.snapshot()[1]).toMatchObject({ state: { type: "submit", risk: "submit" } })
    expect(await act(() => api.invoke("Send", "press"))).toMatchObject({ ok: true })
    expect(sent).toEqual(["Ship it"])
    expect(api.snapshot()[0]).toMatchObject({ state: { value: "", canSend: false } })
  })

  test("Tokenizer adds, removes and replaces values through its own change handler", async () => {
    const changes: string[][] = []
    act(() =>
      root.render(
        <AgentBridge allow={() => true}>
          <Tokenizer aria-label="Tags" defaultValue={["design"]} max={3} onValueChange={(value) => changes.push(value)} />
        </AgentBridge>
      )
    )
    const api = bridge()!
    expect(api.snapshot()).toEqual([
      expect.objectContaining({
        name: "Tags",
        kind: "tokenizer",
        state: { value: ["design"], max: 3, invalid: false },
        actions: ["add", "remove", "setValue", "clear"],
      }),
    ])
    expect(await act(() => api.invoke("Tags", "add", { value: " research " }))).toMatchObject({ ok: true, entry: { state: { value: ["design", "research"] } } })
    expect(await act(() => api.invoke("Tags", "add", { value: "design" }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Tags", "remove", { value: "design" }))).toMatchObject({ ok: true, entry: { state: { value: ["research"] } } })
    expect(await act(() => api.invoke("Tags", "setValue", { value: ["a", "b", "c", "d"] }))).toMatchObject({ ok: false, reason: "failed" })
    expect(await act(() => api.invoke("Tags", "setValue", { value: ["a", "b", "a"] }))).toMatchObject({ ok: true, entry: { state: { value: ["a", "b"] } } })
    expect(await act(() => api.invoke("Tags", "clear"))).toMatchObject({ ok: true, entry: { state: { value: [] } } })
    expect(changes).toEqual([["design", "research"], ["research"], ["a", "b"], []])
    expect(host.querySelectorAll('[data-slot="token"]')).toHaveLength(0)
  })
})
