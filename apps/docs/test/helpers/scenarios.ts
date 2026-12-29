// Plays a component's scenarios in jsdom, for React, Vue and Svelte alike. jsdom has no layout and runs no default
// actions, so this sends the events Chromium sends for each step. .claude/skills/verify/playground/scenarios.mjs plays the
// same data with a real pointer and keyboard. Steps and data format: .claude/skills/verify/interaction-scenarios.md
import { expect, test, vi } from "vitest"

import type { ScenarioApp } from "./scenario-app"

export type Scenario = {
  name: string
  /** The target of a step that names none. */
  on?: string
  touch?: boolean
  dir?: "ltr" | "rtl"
  props?: Record<string, unknown>
  steps: unknown[][]
}

export type ScenarioData = {
  /** Short names for the selectors the steps use. A name that is not listed is read as a selector. */
  targets: Record<string, string>
  target: string
  scenarios: Scenario[]
}

export type Field = {
  app: ScenarioApp
  set: (props: Record<string, unknown>) => unknown
  /** Runs something that changes the field and waits until the framework has drawn it. */
  flush: (run: () => unknown) => unknown
  destroy: () => void
}

type Options = { button?: number; x?: number; y?: number; shiftKey?: boolean; altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }
type TextField = HTMLInputElement | HTMLTextAreaElement

const FOCUSABLE = "button, input, select, textarea, a[href], [tabindex]"
const isDisabled = (element: Element) => element.matches(":disabled")
const isTextField = (element: unknown): element is TextField => element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement

/** One test per scenario. Each mounts the component, plays the steps, unmounts and expects no timer left. */
export function scenarioTests(data: ScenarioData, mount: (scenario: Scenario) => Field | Promise<Field>) {
  test.each(data.scenarios)("$name", async scenario => {
    vi.useFakeTimers()
    try {
      const field = await mount(scenario)
      // Vue drops an event that carries the same time as the mount, and the fake clock stands still.
      vi.advanceTimersByTime(1)
      try {
        await playScenario(scenario, field, data)
      } finally {
        field.destroy()
      }
      // Svelte clears its own event record on a zero timer.
      vi.advanceTimersByTime(0)
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })
}

export async function playScenario(scenario: Scenario, field: Field, data: Pick<ScenarioData, "targets" | "target">) {
  const { touch = false, steps, dir } = scenario
  const defaultTarget = scenario.on ?? data.target
  const selector = (name: string) => data.targets[name] ?? name
  const query = (name: string) => document.querySelector<HTMLElement>(selector(name))
  const find = (name: string) => {
    const element = query(name)
    if (!element) throw new Error(`Nothing matches ${selector(name)}`)
    return element
  }

  let pressed: { name: string; element: HTMLElement; x: number; y: number; modifiers: Options } | null = null
  // Where the pointer is, counted from the press.
  let at = { x: 0, y: 0 }
  let mouseButton = 0
  let over: string | null = null
  let entered = false
  // A prevented pointerdown keeps every mouse event of that press back.
  let mouseEvents = true
  let composing: { element: TextField; before: string; after: string } | null = null

  // False when a listener prevented the default, which is what decides the next event.
  const send = async (target: EventTarget, event: Event) => {
    let allowed = true
    await field.flush(() => { allowed = target.dispatchEvent(event) })
    return allowed
  }
  const pointer = (target: EventTarget, type: string, { x = at.x, y = at.y, ...keys }: Options = {}) => {
    const leaving = type === "pointerleave"
    const event = new MouseEvent(type, {
      bubbles: !leaving,
      cancelable: true,
      button: type === "pointermove" ? 0 : mouseButton,
      buttons: pressed && !type.endsWith("up") ? 1 : 0,
      clientX: (pressed?.x ?? 0) + x,
      clientY: (pressed?.y ?? 0) + y,
      relatedTarget: type === "pointerout" ? document.body : null,
      ...keys,
    })
    Object.defineProperties(event, { pointerId: { value: 1 }, pointerType: { value: touch ? "touch" : "mouse" }, isPrimary: { value: true } })
    return send(target, event)
  }
  // React listens to pointerout, Vue and Svelte to pointerleave.
  const leave = async () => {
    entered = false
    await pointer(pressed!.element, "pointerout")
    await pointer(pressed!.element, "pointerleave")
  }
  const held = () => {
    if (!pressed) throw new Error("Nothing is pressed")
    // A removed element sends nothing further up, and the browser then targets the page.
    return pressed.element.isConnected ? pressed.element : document.body
  }
  const focus = (element: Element | null) =>
    field.flush(() => {
      const target = element?.closest<HTMLElement>(FOCUSABLE)
      if (target) target.focus()
      else (document.activeElement as HTMLElement | null)?.blur()
    })

  const key = async (name: string, options: Options = {}) => {
    const target = document.activeElement ?? document.body
    const init = { ...options, key: name, bubbles: true, cancelable: true, isComposing: composing !== null, keyCode: composing ? 229 : 0 }
    const allowed = await send(target, new KeyboardEvent("keydown", init))
    if (allowed && name === "Enter" && target.matches("button, a[href]")) await field.flush(() => (target as HTMLElement).click())
    if (allowed && name === "Tab") {
      const stops = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(element => element.tabIndex >= 0 && !isDisabled(element) && !element.closest("[hidden]"))
      const next = stops[stops.indexOf(target as HTMLElement) + (options.shiftKey ? -1 : 1)]
      await field.flush(() => (next ? next.focus() : (target as HTMLElement).blur()))
    }
    const released = await send(document.activeElement ?? document.body, new KeyboardEvent("keyup", init))
    if (allowed && released && name === " " && target.matches("button, input[type=checkbox], input[type=radio]")) await field.flush(() => (target as HTMLElement).click())
  }

  const textField = async (name: string) => {
    const element = find(name)
    if (!isTextField(element)) throw new Error(`${selector(name)} takes no text`)
    await field.flush(() => element.focus())
    return element
  }
  const editable = (element: TextField) => !element.readOnly && !element.disabled
  // The prototype's setter, so React sees the change.
  const write = (element: TextField, value: string, caret: number) => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value")!.set!.call(element, value)
    element.setSelectionRange?.(caret, caret)
  }
  const input = async (element: TextField, value: string, caret: number, init: InputEventInit) => {
    if (!(await send(element, new InputEvent("beforeinput", { bubbles: true, cancelable: true, ...init })))) return
    write(element, value, caret)
    await send(element, new InputEvent("input", { bubbles: true, ...init }))
  }

  // Types key by key where the caret or the selection is.
  const keys = async (element: TextField, text: string) => {
    for (const character of text) {
      const init = { key: character, bubbles: true, cancelable: true }
      if ((await send(element, new KeyboardEvent("keydown", init))) && editable(element)) {
        const at = element.selectionStart ?? element.value.length
        const end = element.selectionEnd ?? at
        await input(element, element.value.slice(0, at) + character + element.value.slice(end), at + character.length, { inputType: "insertText", data: character })
      }
      await send(element, new KeyboardEvent("keyup", init))
    }
  }

  const compose = async (name: string, text: string, done: boolean) => {
    if (!composing) {
      const element = await textField(name)
      if (!editable(element)) return
      composing = { element, before: element.value, after: "" }
      await send(element, new CompositionEvent("compositionstart", { bubbles: true, data: "" }))
    }
    const { element, before, after } = composing
    await send(element, new CompositionEvent("compositionupdate", { bubbles: true, data: text }))
    await input(element, before + text + after, before.length + text.length, { inputType: "insertCompositionText", data: text, isComposing: true })
    if (!done) return
    composing = null
    await send(element, new CompositionEvent("compositionend", { bubbles: true, data: text }))
  }

  const check = (actual: unknown, expected: unknown, step: unknown[]) => expect(actual, JSON.stringify(step)).toEqual(expected)

  const actions: Record<string, (args: any[], step: unknown[]) => unknown> = {
    async press(args) {
      const name: string = typeof args[0] === "string" ? args[0] : defaultTarget
      const { x = 0, y = 0, ...options }: Options = (typeof args[0] === "string" ? args[1] : args[0]) ?? {}
      const element = find(name)
      const box = element.getBoundingClientRect()
      mouseButton = options.button ?? 0
      at = { x: 0, y: 0 }
      const modifiers: Options = {
        ...(options.shiftKey ? { shiftKey: true } : {}),
        ...(options.altKey ? { altKey: true } : {}),
        ...(options.ctrlKey ? { ctrlKey: true } : {}),
        ...(options.metaKey ? { metaKey: true } : {}),
      }
      pressed = { name, element, x: box.x + box.width / 2 + x, y: box.y + box.height / 2 + y, modifiers }
      over = name
      entered = true
      mouseEvents = true
      if (isDisabled(element)) return
      mouseEvents = await pointer(element, "pointerdown", options)
      if (mouseEvents && (await pointer(element, "mousedown", options))) await focus(element)
    },
    async release() {
      const element = over === null ? null : query(over)
      const modifiers = pressed?.modifiers ?? {}
      // With no element under the pointer the page gets the release, which ends a drag.
      if (!element) await pointer(document.body, "pointerup", modifiers)
      else if (!isDisabled(element)) {
        await pointer(element, "pointerup", modifiers)
        if (mouseEvents) await pointer(element, "mouseup", modifiers)
        if (touch) {
          await pointer(element, "pointerout")
          await pointer(element, "pointerleave")
        }
        // A click needs the press and the release on the same element, and the primary button.
        if (element === pressed?.element && mouseButton === 0) {
          if (Object.keys(modifiers).length)
            await send(element, new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...modifiers }))
          else await field.flush(() => element.click())
        }
      }
      pressed = null
    },
    async move([to]) {
      if (typeof to !== "string") {
        // Like a real pointer, one coordinate left out is back at the press position.
        const { x = 0, y = 0, ...keys } = to as Options
        at = { x, y }
        await pointer(pressed ? held() : find(defaultTarget), "pointermove", keys)
      } else if (!pressed) {
        await pointer(find(to), "pointermove")
      } else {
        if (entered && to !== pressed.name) await leave()
        over = to
        entered = to === pressed.name
      }
    },
    async leave() {
      held()
      if (entered) await leave()
      over = null
    },
    return() {
      held()
      over = pressed!.name
      entered = true
    },
    cancel: () => pointer(held(), "pointercancel"),
    // A second finger is not the primary pointer, so the browser sends no mouse events, no click and moves no focus.
    async tap([name]) {
      const element = find(name)
      if (isDisabled(element)) return
      const box = element.getBoundingClientRect()
      for (const type of ["pointerdown", "pointerup"]) {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 })
        Object.defineProperties(event, { pointerId: { value: 2 }, pointerType: { value: "touch" }, isPrimary: { value: false } })
        await send(element, event)
      }
    },
    activate: ([name = defaultTarget]) => field.flush(() => find(name).click()),
    focus: ([name = defaultTarget]) => field.flush(() => find(name).focus()),
    blur: () => field.flush(() => (document.activeElement as HTMLElement | null)?.blur()),
    key: ([name, options]) => key(name, options),
    async type([name, text]) {
      const element = await textField(name)
      await field.flush(() => element.setSelectionRange?.(element.value.length, element.value.length))
      await keys(element, text as string)
    },
    keys: ([text]) => keys(document.activeElement as TextField, text),
    async fill([name, text]) {
      const element = await textField(name)
      if (editable(element)) await input(element, text, text.length, text ? { inputType: "insertText", data: text } : { inputType: "deleteContentBackward" })
    },
    compose: ([name, text]) => compose(name, text, false),
    commit: ([name, text]) => compose(name, text, true),
    // In slices, so the framework draws between two timers as it does in a browser.
    async wait([ms]) {
      for (let left = ms as number; left > 0; left -= 10) await field.flush(() => vi.advanceTimersByTime(Math.min(left, 10)))
    },
    set: ([props]) => field.flush(() => field.set(props)),
    hold: () => field.app.hold(),
    accept: () => field.flush(() => field.app.accept()),
    expect: (values, step) => check(field.app.calls.value ?? [], values, step),
    called: ([prop, ...values], step) => check(field.app.calls[prop] ?? [], values, step),
    shows: ([name, ...values], step) =>
      check([...document.querySelectorAll(selector(name))].map(element => (isTextField(element) ? element.value : element.textContent!.trim())), values, step),
    focused: ([name], step) => expect(document.activeElement, JSON.stringify(step)).toBe(find(name)),
    selected: ([name, text], step) => {
      const element = find(name) as TextField
      check(element.value.slice(element.selectionStart ?? 0, element.selectionEnd ?? 0), text, step)
    },
    attr: ([name, attribute, value], step) => check(find(name).getAttribute(attribute), value, step),
    refers([name, attribute, text], step) {
      const ids = find(name).getAttribute(attribute)
      check(ids === null ? null : ids.split(" ").map(id => document.getElementById(id)?.textContent?.trim()).join(" "), text, step)
    },
  }

  const root = document.documentElement
  const before = root.getAttribute("dir")
  if (dir) await field.flush(async () => {
    root.setAttribute("dir", dir)
    await Promise.resolve()
  })
  try {
    for (const step of steps) {
      const [name, ...args] = step
      if (!Object.hasOwn(actions, name as string)) throw new Error(`Unknown step ${String(name)}`)
      await actions[name as string](args, step)
      // A pressed element that turns disabled ignores the pointer, which the browser reports as a leave.
      // Widened again: the steps above assign pressed, which the type checker does not follow into the loop.
      const current = pressed as { element: HTMLElement } | null
      if (current?.element.isConnected && isDisabled(current.element) && entered) await leave()
    }
  } finally {
    await field.flush(() => {
      if (before === null) root.removeAttribute("dir")
      else root.setAttribute("dir", before)
    })
  }
}
