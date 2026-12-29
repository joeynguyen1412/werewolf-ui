// @vitest-environment jsdom
// The runner every component's scenarios go through. A runner that sends the wrong events, or a check that cannot fail,
// would pass any component, so both are tested here on plain DOM.
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { createScenarioApp } from "./helpers/scenario-app"
import { playScenario, type Field, type Scenario } from "./helpers/scenarios"

const targets = { go: "#go", other: "#other", text: "input", option: "li" }
let root: HTMLElement
let log: string[]
let field: Field

beforeEach(() => {
  vi.useFakeTimers()
  log = []
  root = document.body.appendChild(document.createElement("div"))
  root.innerHTML = `<button id="go">Go</button><button id="other">Other</button><input aria-describedby="hint"><p id="hint">A hint</p><ul><li>One</li><li>Two</li></ul>`
  const events = ["pointerdown", "mousedown", "pointermove", "pointerup", "mouseup", "click", "pointercancel", "pointerout", "keydown", "keyup", "input", "compositionstart", "compositionupdate", "compositionend"]
  for (const type of events) {
    root.addEventListener(type, event => {
      const target = (event.target as Element).id || (event.target as Element).localName
      const mouse = event as MouseEvent & { pointerId?: number; pointerType?: string }
      const key = event as KeyboardEvent
      const extra = type === "pointermove" ? ` ${mouse.clientX},${mouse.clientY} id=${mouse.pointerId} ${mouse.pointerType}${mouse.shiftKey ? " shift" : ""}`
        : type === "keydown" ? ` ${key.key}${key.isComposing ? " composing" : ""}${key.shiftKey ? " shift" : ""}`
        : type === "compositionend" ? ` ${(event as CompositionEvent).data}` : ""
      log.push(`${type} ${target}${extra}`)
    })
  }
  const app = createScenarioApp(() => {})
  field = { app, set: vi.fn(), flush: run => { run() }, destroy: () => root.remove() }
})
afterEach(() => { root.remove(); vi.useRealTimers() })

const play = (steps: unknown[][], scenario: Partial<Scenario> = {}) => playScenario({ name: "", ...scenario, steps }, field, { targets, target: "go" })
const q = <T extends Element = HTMLElement>(selector: string) => root.querySelector(selector) as unknown as T

test("press and release on one element send the pointer and mouse events, then the click, and focus it", async () => {
  await play([["press"], ["release"]])
  expect(log).toEqual(["pointerdown go", "mousedown go", "pointerup go", "mouseup go", "click go"])
  expect(document.activeElement).toBe(q("#go"))
})

test("a press whose pointerdown is prevented sends no mouse events and moves no focus", async () => {
  q("#go").addEventListener("pointerdown", event => event.preventDefault())
  await play([["press"], ["release"]])
  expect(log).toEqual(["pointerdown go", "pointerup go", "click go"])
  expect(document.activeElement).toBe(document.body)
})

test("a right press gets no click", async () => {
  await play([["press", { button: 2 }], ["release"]])
  expect(log).not.toContain("click go")
})

test("a move keeps the pointer on the pressed element and counts from where it was pressed", async () => {
  await play([["press"], ["move", { x: 30, y: -4, shiftKey: true }], ["release"]])
  expect(log).toContain("pointermove go 30,-4 id=1 mouse shift")
  expect(log).toContain("click go")
})

test("a press offset starts the pointer at that offset and moves from there", async () => {
  const seen: string[] = []
  for (const type of ["pointerdown", "pointermove", "pointerup"])
    q("#go").addEventListener(type, event => seen.push(`${type} ${(event as MouseEvent).clientX},${(event as MouseEvent).clientY}`))
  await play([["press", { x: 6, y: -2 }], ["move", { x: 10 }], ["release"]])
  expect(seen).toEqual(["pointerdown 6,-2", "pointermove 16,-2", "pointerup 16,-2"])
})

test("a release or cancel after a move happens where the pointer is", async () => {
  const at: string[] = []
  for (const type of ["pointerup", "pointercancel"]) q("#go").addEventListener(type, event => at.push(`${type} ${(event as MouseEvent).clientX},${(event as MouseEvent).clientY}`))
  await play([["press"], ["move", { x: 5, y: 90 }], ["release"], ["press"], ["move", { y: 7 }], ["cancel"], ["release"], ["press"], ["release"]])
  expect(at).toEqual(["pointerup 5,90", "pointercancel 0,7", "pointerup 0,7", "pointerup 0,0"])
})

test("a move to another target leaves the pressed one, and releases over the other without a click", async () => {
  await play([["press"], ["move", "other"], ["release"]])
  expect(log.filter(line => !line.startsWith("pointerdown") && !line.startsWith("mousedown"))).toEqual(["pointerout go", "pointerup other", "mouseup other"])
})

test("a move with nothing pressed hovers the target", async () => {
  await play([["move", "other"]])
  expect(log).toEqual(["pointermove other 0,0 id=1 mouse"])
})

test("touch carries its pointer type and leaves before the click", async () => {
  await play([["press"], ["move", { x: 1 }], ["release"]], { touch: true })
  expect(log).toContain("pointermove go 1,0 id=1 touch")
  expect(log.indexOf("pointerout go")).toBeLessThan(log.indexOf("click go"))
})

test("cancel, leave and return", async () => {
  await play([["press"], ["cancel"], ["leave"], ["return"], ["release"]])
  expect(log).toContain("pointercancel go")
  expect(log).toContain("pointerout go")
  expect(log).toContain("click go")
})

test("tap sends a second pointer that is not the primary one, with no click or focus", async () => {
  const seen: string[] = []
  for (const type of ["pointerdown", "pointerup"]) q("#other").addEventListener(type, event => seen.push(`${type} ${(event as PointerEvent).pointerId} ${(event as PointerEvent).isPrimary}`))
  await play([["press"], ["tap", "other"], ["release"]], { touch: true })
  expect(seen).toEqual(["pointerdown 2 false", "pointerup 2 false"])
  expect(log).not.toContain("click other")
  expect(document.activeElement).toBe(q("#go"))
})

test("Enter and Space click a button unless the key is prevented", async () => {
  await play([["focus", "go"], ["key", "Enter"], ["key", " "]])
  expect(log.filter(line => line === "click go")).toHaveLength(2)
  log = []
  q("#go").addEventListener("keydown", event => event.preventDefault())
  await play([["key", "Enter"]])
  expect(log).toEqual(["keydown go Enter", "keyup go"])
})

test("Tab and shift Tab move focus, and blur drops it", async () => {
  await play([["focus", "go"], ["key", "Tab"], ["focused", "other"], ["key", "Tab", { shiftKey: true }], ["focused", "go"], ["blur"]])
  expect(document.activeElement).toBe(document.body)
})

test("type adds at the caret, and fill replaces the text or clears it", async () => {
  await play([["type", "text", "12"], ["type", "text", "3"], ["shows", "text", "123"], ["fill", "text", "9"], ["shows", "text", "9"], ["fill", "text", ""], ["shows", "text", ""]])
  expect(log.filter(line => line === "input input")).toHaveLength(5)
})

test("keys type where the caret or the selection is, and selected reads the selection", async () => {
  await play([["type", "text", "abc"], ["selected", "text", ""]])
  q<HTMLInputElement>("input").setSelectionRange(1, 3)
  await play([["selected", "text", "bc"], ["keys", "z"], ["shows", "text", "az"], ["selected", "text", ""]])
})

test("a read only field takes no typing", async () => {
  q<HTMLInputElement>("input").readOnly = true
  await play([["type", "text", "1"], ["shows", "text", ""]])
})

test("composition builds the text, marks keys as composing, and ends with the committed text", async () => {
  await play([["type", "text", "a"], ["compose", "text", "ni"], ["key", "Enter"], ["shows", "text", "ani"], ["commit", "text", "你"], ["shows", "text", "a你"], ["key", "Enter"]])
  expect(log).toContain("compositionstart input")
  expect(log).toContain("keydown input Enter composing")
  expect(log).toContain("compositionend input 你")
  expect(log.at(-2)).toBe("keydown input Enter")
})

test("wait moves the clock, and set hands the props to the field", async () => {
  const fired = vi.fn()
  setTimeout(fired, 50)
  await play([["wait", 50], ["set", { disabled: true }]])
  expect(fired).toHaveBeenCalled()
  expect(field.set).toHaveBeenCalledWith({ disabled: true })
})

test("a wait lets the framework draw between two timers", async () => {
  const order: string[] = []
  setTimeout(() => order.push("first"), 100)
  setTimeout(() => order.push("second"), 200)
  field = { ...field, flush: run => { run(); order.push("drawn") } }
  await play([["wait", 250]])
  expect(order.slice(order.indexOf("first"), order.indexOf("second"))).toContain("drawn")
  expect(vi.getTimerCount()).toBe(0)
})

test("the app stores what it is asked, or holds it until it accepts", async () => {
  const stored: unknown[] = []
  const app = createScenarioApp(props => stored.push(props))
  field = { ...field, app }
  q("#go").addEventListener("click", () => app.change("value", app.calls.value?.length ?? 0))
  q("#other").addEventListener("click", () => app.change("open", true))
  await play([["activate"], ["expect", 0], ["hold"], ["activate"], ["activate", "other"], ["expect", 0, 1], ["called", "open", true]])
  expect(stored).toEqual([{ value: 0 }])
  await play([["accept"], ["expect", 0, 1]])
  expect(stored).toEqual([{ value: 0 }, { value: 1 }, { open: true }])
})

test("the checks read attributes, the element an attribute names, and every match", async () => {
  await play([["shows", "option", "One", "Two"], ["shows", "li.gone"], ["attr", "text", "aria-describedby", "hint"], ["attr", "text", "aria-invalid", null], ["refers", "text", "aria-describedby", "A hint"], ["refers", "go", "aria-describedby", null]])
})

test.each([
  ["expect", 1],
  ["called", "open", true],
  ["shows", "option", "One"],
  ["focused", "go"],
  ["selected", "text", "x"],
  ["attr", "text", "aria-describedby", "no"],
  ["refers", "text", "aria-describedby", "no"],
])("a wrong %s check fails", async (...step) => {
  await expect(play([step])).rejects.toThrow()
})

test.each([["jump"], ["press", "#missing"]])("an unknown step or target fails: %s", async (...step) => {
  await expect(play([step])).rejects.toThrow()
})

test("a disabled pressed element is left, and takes no release", async () => {
  q("#go").addEventListener("mousedown", () => q<HTMLButtonElement>("#go").setAttribute("disabled", ""))
  await play([["press"], ["release"]])
  expect(log).toContain("pointerout go")
  expect(log).not.toContain("pointerup go")
})

test("dir is set on the document for one scenario only", async () => {
  const seen: string[] = []
  q("#go").addEventListener("click", () => seen.push(document.documentElement.dir))
  await play([["activate"]], { dir: "rtl" })
  expect(seen).toEqual(["rtl"])
  expect(document.documentElement.getAttribute("dir")).toBeNull()
})

test("a press with modifier keys keeps them on the release and click", async () => {
  const seen: string[] = []
  for (const type of ["mousedown", "mouseup", "click"])
    q("#go").addEventListener(type, event => {
      const mouse = event as MouseEvent
      seen.push(`${type} ${mouse.shiftKey} ${mouse.ctrlKey} ${mouse.metaKey}`)
    })
  await play([["press", "go", { shiftKey: true, ctrlKey: true }], ["release"]])
  expect(seen).toEqual(["mousedown true true false", "mouseup true true false", "click true true false"])
})
