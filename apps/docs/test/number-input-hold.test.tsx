// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { createStepButtons } from "@/registry/werewolf/lib/number-input-hold"
import { NumberInput, type NumberInputProps } from "@/registry/werewolf/ui/number-input"
import { playScenario, scenarios } from "./number-input-scenarios"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

function mount(initial: Partial<NumberInputProps>) {
  const root = document.body.appendChild(document.createElement("div"))
  const calls: unknown[] = []
  let set!: (props: Partial<NumberInputProps>) => void
  function App() {
    const [props, setProps] = React.useState<Partial<NumberInputProps>>({ value: 0, ...initial })
    set = next => setProps(current => ({ ...current, ...next }))
    return <NumberInput {...props} onValueChange={value => { calls.push(value); set({ value }) }} />
  }
  const app = createRoot(root)
  act(() => app.render(<App />))
  return {
    root,
    calls,
    set: (props: Partial<NumberInputProps>) => act(() => set(props)),
    flush: (run: () => unknown) => act(() => { run() }),
    destroy: () => { act(() => app.unmount()); root.remove() },
  }
}

test.each(scenarios)("$name", async scenario => {
  const field = mount(scenario.props ?? {})
  try {
    await playScenario(scenario, field)
  } finally {
    field.destroy()
  }
  expect(vi.getTimerCount()).toBe(0)
})

test("a new press restarts the delay, and two fields do not share a hold", () => {
  const first = vi.fn()
  const second = vi.fn()
  const a = createStepButtons(first)
  const b = createStepButtons(second)
  a.press(1)
  b.press(1)
  vi.advanceTimersByTime(400)
  a.press(-1)
  vi.advanceTimersByTime(50)
  expect(first).not.toHaveBeenCalled()
  expect(second.mock.calls).toEqual([[1]])
  b.cancel()
  vi.advanceTimersByTime(400)
  expect(first.mock.calls).toEqual([[-1]])
  a.cancel()
  expect(vi.getTimerCount()).toBe(0)
})

test("a step that unmounts the field leaves no timer behind", () => {
  const buttons = createStepButtons(() => buttons.cancel())
  buttons.press(1)
  vi.advanceTimersByTime(450)
  expect(vi.getTimerCount()).toBe(0)
})
