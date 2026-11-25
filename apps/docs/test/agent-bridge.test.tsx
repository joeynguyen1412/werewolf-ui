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
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { Input } from "@/registry/werewolf/ui/input"
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/ui/radio-group"
import { Switch } from "@/registry/werewolf/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import { Textarea } from "@/registry/werewolf/ui/textarea"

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
